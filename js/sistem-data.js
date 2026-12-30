/* =========================================================
   girus · Sistem tanımları: ilk kayıtlar, modül parametreleri ve günlük kurlar
   js/tanim-data.js'ten sonra, diğer verilerden önce yüklenir. Kayıtlar örnektir.
   ========================================================= */
(() => {
  const O = window.ORTAK, T = window.TANIM, Y = new Date().getFullYear(), r2 = O.round2;
  const L = (alanlar, l) => l.map((x, i) => ({ id: i + 1, aktif: true, ...Object.fromEntries(alanlar.split(' ').map((a, j) => [a, x[j]])) }));
  const gun = (n) => O.iso(new Date(Date.now() + n * 864e5)), I = window.IRSALIYE, F = window.FATURA, S = window.SIPARIS, H = (m, o) => Object.entries(o || {}).map(([k, n]) => [m, k, n]);
  const ILLER = 'Adana,Adıyaman,Afyonkarahisar,Ağrı,Amasya,Ankara,Antalya,Artvin,Aydın,Balıkesir,Bilecik,Bingöl,Bitlis,Bolu,Burdur,Bursa,Çanakkale,Çankırı,Çorum,Denizli,Diyarbakır,Edirne,Elazığ,Erzincan,Erzurum,Eskişehir,Gaziantep,Giresun,Gümüşhane,Hakkari,Hatay,Isparta,Mersin,İstanbul,İzmir,Kars,Kastamonu,Kayseri,Kırklareli,Kırşehir,Kocaeli,Konya,Kütahya,Malatya,Manisa,Kahramanmaraş,Mardin,Muğla,Muş,Nevşehir,Niğde,Ordu,Rize,Sakarya,Samsun,Siirt,Sinop,Sivas,Tekirdağ,Tokat,Trabzon,Tunceli,Şanlıurfa,Uşak,Van,Yozgat,Zonguldak,Aksaray,Bayburt,Karaman,Kırıkkale,Batman,Şırnak,Bartın,Ardahan,Iğdır,Yalova,Karabük,Kilis,Osmaniye,Düzce'.split(',');
  // Son 10 günün örnek kurları; en yeni satır uygulamanın kullandığı kurdur
  const KURLAR = (() => { const l = []; let id = 0; for (let g = 0; g < 10; g += 1) [['USD', 35.184], ['EUR', 38.6215]].forEach(([doviz, k]) => { const s = r2(k * (1 - g * 0.0006) * 1e4) / 1e4; [['Döviz Alış', 0.998], ['Döviz Satış', 1], ['Efektif Alış', 0.997], ['Efektif Satış', 1.0015]].forEach(([tip, c]) => l.push({ id: ++id, aktif: true, tarih: gun(-g), doviz, tip, kur: Math.round(s * c * 1e4) / 1e4, kaynak: 'TCMB' })); }); return l; })();
  Object.assign(T.SEED, {
    firma: L('kod ad kisa kurTip vd vkn il tel para', [['ZDTEST', 'ZD TEST FİRMASI', 'ZD Test', 'Döviz Satış', 'Örnek V.D.', '1234567890', 'İstanbul', '0212 000 00 00', 'TRY'], ['UYUM01', 'UYUMSOFT MERKEZ', 'Uyum Merkez', 'Döviz Satış', 'Örnek V.D.', '1234567891', 'İstanbul', '0212 000 00 01', 'TRY']]),
    isyeri: L('kod ad firma adres il tel vkn', [['ZDTEST', 'ZD TEST FİRMASI', 'ZDTEST', 'Örnek Mah. Deneme Cad. No:1 Ataşehir', 'İstanbul', '0212 000 00 00', '1234567890'], ['UYUM01', 'UYUMSOFT MERKEZ', 'UYUM01', 'Örnek Mah. Teknopark No:2 Esenler', 'İstanbul', '0212 000 00 01', '1234567891']]),
    ulke: L('kod ad para', [['TR', 'Türkiye', 'TRY'], ['DE', 'Almanya', 'EUR'], ['US', 'Amerika Birleşik Devletleri', 'USD'], ['FR', 'Fransa', 'EUR'], ['IT', 'İtalya', 'EUR']]),
    il: ILLER.map((ad, i) => ({ id: i + 1, aktif: true, kod: String(i + 1).padStart(2, '0'), ad, ulke: 'TR' })),
    ilce: L('ad il', [['Ataşehir', '34'], ['Kadıköy', '34'], ['Esenler', '34'], ['Başakşehir', '34'], ['Çankaya', '06'], ['Konak', '35'], ['Osmangazi', '16'], ['Muratpaşa', '07'], ['Gebze', '41'], ['Selçuklu', '42']]),
    kurTip: L('kod ad yerel', [['Döviz Alış', 'TCMB döviz alış', 'TRY'], ['Döviz Satış', 'TCMB döviz satış', 'TRY'], ['Efektif Alış', 'TCMB efektif alış', 'TRY'], ['Efektif Satış', 'TCMB efektif satış', 'TRY']]),
    paraBirimi: L('kod ad simge kurus', [['TRY', 'Türk lirası', '₺', 'Kuruş'], ['USD', 'ABD doları', '$', 'Cent'], ['EUR', 'Euro', '€', 'Cent']]),
    kur: KURLAR,
    bankaTanim: L('kod ad il', [['9001', 'Örnek Banka A.Ş.', 'İstanbul'], ['9002', 'Deneme Katılım Bankası', 'İstanbul']]), sube: L('banka kod ad il', [['9001', '001', 'Merkez Şube', 'İstanbul'], ['9002', '014', 'Sanayi Şubesi', 'Kocaeli']]),
    vergiTip: L('kod ad', [['KDV', 'Katma değer vergisi'], ['STP', 'Stopaj'], ['TVK', 'KDV tevkifatı'], ['OTV', 'Özel tüketim vergisi']]),
    vergi: L('kod ad tip oran', [['KDV20', 'KDV %20', 'KDV', 20], ['KDV10', 'KDV %10', 'KDV', 10], ['KDV1', 'KDV %1', 'KDV', 1], ['KDV0', 'KDV istisna', 'KDV', 0], ['STP20', 'Serbest meslek stopajı', 'STP', 20], ['TVK910', 'Tevkifat 9/10', 'TVK', 90], ['TVK510', 'Tevkifat 5/10', 'TVK', 50]]),
    vergiSema: L('ad bas bit belge satir', [['Standart satış', `${Y}-01-01`, '', true, [{ vergi: 'KDV20', etki: 'Ekle' }]], ['Serbest meslek', `${Y}-01-01`, '', true, [{ vergi: 'STP20', etki: 'Düş' }, { vergi: 'KDV20', etki: 'Ekle' }]]]),
    vergiDaire: L('kod ad il', [['034201', 'Ataşehir', 'İstanbul'], ['034202', 'Kadıköy', 'İstanbul'], ['006201', 'Çankaya', 'Ankara'], ['035201', 'Konak', 'İzmir']]),
    entKod: L('kod ad', [['STD', 'Standart entegrasyon'], ['IHR', 'İhracat entegrasyonu']]),
    entVergi: L('kod ad vergi alis alisIade satis satisIade', [['KDV20', 'KDV %20', 'KDV20', '191 01 020', '391 01 020', '391 01 020', '191 01 020']]), entIskonto: L('kod ad iskonto alis alisIade satis satisIade', []),
    entMuh: L('isyeri kod ad vergiEnt yArti yEksi', [['ZDTEST', 'STD', 'Standart entegrasyon', 'KDV20', '649 01 001', '659 01 001']]),
    entStok: L('tur kod ad alis alisIade satis satisIade smm', [['Stok', 'TM', 'Ticari mal', '153 01 001', '153 01 001', '600 01 001', '610 01 001', '621 01 001'], ['Stok', 'IHR', 'İhraç edilen mal', '153 01 001', '153 01 001', '601 01 001', '610 01 001', '621 01 001'], ['Hizmet', 'HZM', 'Satılan hizmet', '', '', '600 01 001', '610 01 001', '']]),
    entKart: L('tur kod ad hesap', [['Cari', 'MUS', 'Yurt içi müşteri', '120 1'], ['Cari', 'TED', 'Yurt içi tedarikçi', '320 1'], ['Kasa', 'KSA', 'TL kasa', '100 1 1 00'], ['Banka', 'BNK', 'TL banka', '102 1 001']]),
    hareketKod: L('modul kod ad', [...H('Fatura', F && F.HAREKET), ...H('İrsaliye', I && I.HAREKET), ...H('Satış Siparişi', S && S.HAREKET), ...H('Satınalma Siparişi', { 'SAS-101': 'Yurt içi satınalma', 'SAS-102': 'İthalat siparişi' }), ...H('Satış Teklifi', { 'TKL-101': 'Yurt içi teklif', 'TKL-102': 'İhracat teklifi' }), ...H('Satınalma Teklifi', { 'ATK-101': 'Yurt içi satınalma teklifi', 'ATK-102': 'İthalat teklifi' }), ...H('Satınalma Talebi', { 'TLP-101': 'Satınalma talebi' }), ...H('Talep Formu', { 'TFR-101': 'Malzeme talep formu' }), ...H('Stok', { 'STG-101': 'Stok girişi', 'STG-102': 'Üretimden giriş', 'STC-101': 'Sarf çıkışı', 'STC-102': 'Fire çıkışı', 'STT-101': 'Depolar arası transfer' }), ...H('Bağımsız Seri', { 'SRG-101': 'Seri girişi', 'SRC-101': 'Seri çıkışı' }), ...H('Kredi', { 'KRD-101': 'Kredi kullanımı', 'KRD-201': 'Kredi ödemesi' }), ...H('Sabit Kıymet', { 'SBK-101': 'Aktifleştirme', 'SBK-201': 'Satış' }), ...H('Üretim', { 'URT-101': 'Üretim emri' })]).map((r) => ({ ...r, yon: /^(FTA|IRS-2|SAS|ATK|TLP|TFR|STG|SRG|KRD-1|SBK-1|URT)/.test(r.kod) ? 'Giriş' : r.kod === 'STT-101' ? 'Transfer' : 'Çıkış', firma: 'ZDTEST' })),
    takvimTip: L('kod ad bas bit cumartesi', [['STD', 'Standart çalışma', '09:00', '18:00', false], ['MGZ', 'Mağaza', '10:00', '21:00', true]]),
    tatil: L('ad tur gun bas bit', [['Yılbaşı', 'Her yıl', '01-01', '', ''], ['Ulusal Egemenlik ve Çocuk Bayramı', 'Her yıl', '04-23', '', ''], ['Emek ve Dayanışma Günü', 'Her yıl', '05-01', '', ''], ['Atatürk’ü Anma, Gençlik ve Spor Bayramı', 'Her yıl', '05-19', '', ''], ['Demokrasi ve Millî Birlik Günü', 'Her yıl', '07-15', '', ''], ['Zafer Bayramı', 'Her yıl', '08-30', '', ''], ['Cumhuriyet Bayramı', 'Her yıl', '10-29', '', '']]),
    mola: L('kod ad bas bit', [['OGLE', 'Öğle arası', '12:30', '13:30'], ['CAY', 'Çay molası', '15:30', '15:45']]),
    fisTip: L('kod ad kart ba belge', [['KT', 'Kasa tahsilat', 'Kasa', 'Borç', 'Makbuz'], ['KO', 'Kasa ödeme', 'Kasa', 'Alacak', 'Makbuz'], ['GH', 'Gelen havale', 'Banka', 'Borç', 'Dekont'], ['HV', 'Giden havale', 'Banka', 'Alacak', 'Dekont'], ['VR', 'Virman', 'Kasa/Banka', 'Borç/Alacak', 'Dekont'], ['BM', 'Banka masrafı', 'Banka', 'Alacak', 'Dekont'], ['MF', 'Mahsup fişi', 'Muhasebe', 'Borç/Alacak', '']]),
    islemTip: L('kod ad kart ba', [['BRC', 'Borç', 'Cari', 'Borç'], ['ALC', 'Alacak', 'Cari', 'Alacak'], ['TAH', 'Tahsilat', 'Cari', 'Alacak'], ['ODM', 'Ödeme', 'Cari', 'Borç']]),
    iskonto: L('kod ad oran sekil duzelt firma bas bit', [['KMP5', 'Kampanya', 5, 'Yüzde', true, 'ZDTEST', '', ''], ['BAYI10', 'Bayi iskontosu', 10, 'Yüzde', false, 'ZDTEST', `${Y}-01-01`, `${Y}-12-31`]]),
    vadeIskonto: L('kod ad gun iskonto bas bit', [['PSN5', 'Peşin ödemeye %5', 0, 'KMP5', '', ''], ['V30', '30 gün vadeli', 30, '', '', '']]),
    ekranRapor: L('ekran rapor', [['Faturalar', 'Matbuu Fatura Dökümü'], ['Satış Siparişleri', 'Matbuu Sipariş Dökümü'], ['Finans Fişleri', 'Matbuu Finans Fiş Dökümü']]),
    raporDizayn: L('ad dosya tur ekran', [['Matbuu Fatura (A4)', 'fatura-a4.repx', 'Fatura', 'Matbuu Fatura Dökümü'], ['Matbuu Sipariş (A4)', 'siparis-a4.repx', 'Sipariş', 'Matbuu Sipariş Dökümü']]),
    portletKat: L('kod ad', [['SATIS', 'Satış göstergeleri'], ['FINANS', 'Finans göstergeleri']]),
    portlet: L('kod ad kategori kaynak yukseklik yenile kullanici', [['P01', 'Bu ayın satışları', 'SATIS', 'Fatura kalemleri', 300, 10, ''], ['P02', 'Kasa ve banka bakiyesi', 'FINANS', 'Banka bakiyeleri', 220, 5, '']]),
    dil: L('kod ad', [['TR', 'Türkçe'], ['EN', 'İngilizce'], ['DE', 'Almanca']]), kontakGrup: L('kod ad', [['MUS', 'Müşteri yetkilileri'], ['TED', 'Tedarikçi yetkilileri']]),
    kontak: L('ad grup cari unvan tel mail', [['Selin Ak', 'MUS', '120 1 001', 'SATINALMA', '0532 000 40 40', 'selin@elmas.example'], ['Okan Er', 'TED', '320 1 001', 'SATIS', '0533 000 50 50', 'okan@tedarikci1.example']]),
    meslek: L('kod ad', [['KYM', 'Kuyumcu'], ['MUH', 'Muhasebeci'], ['TSR', 'Tasarımcı']]), unvan: L('kod ad', [['GM', 'Genel müdür'], ['SATINALMA', 'Satınalma sorumlusu'], ['SATIS', 'Satış sorumlusu'], ['MUHASEBE', 'Muhasebe sorumlusu']]),
    ozelKod: L('kaynak sira kod ad', [['Cari', '1', 'VIP', 'Öncelikli müşteri'], ['Cari', '1', 'STD', 'Standart müşteri'], ['Fatura', '1', 'WEB', 'İnternet satışı'], ['Finans', '1', 'ACIL', 'Acil ödeme']]),
    islemSebep: L('kod ad kaynak', [['HATA', 'Hatalı kayıt', 'Fatura'], ['VAZGEC', 'Müşteri vazgeçti', 'Sipariş'], ['HASAR', 'Hasarlı ürün', 'İade']]),
    gumruk: L('kod ad ulke', [['341200', 'İstanbul Havalimanı Gümrüğü', 'TR'], ['220100', 'Kapıkule Gümrüğü', 'TR']]),
    ekAlan: L('kaynak alan etiket tur zorunlu', [['Cari kart', 'Ek alan 1', 'Mağaza sayısı', 'Sayı', false], ['Fatura', 'Ek alan 1', 'Sevkiyat notu', 'Metin', false]]),
    belgeNo: L('kaynak seri isyeri bas bit ilk son', [['Satış Faturası', 'FTS'], ['İrsaliye', 'ZDI'], ['Satış Siparişi', 'SSP'], ['Satınalma Siparişi', 'SAS'], ['Satış Teklifi', 'TKL'], ['Satınalma Teklifi', 'ATK'], ['Müstahsil Makbuzu', 'MSB'], ['SM Makbuzu', 'SMM']].map(([k, o]) => [k, o, 'ZDTEST', `${Y}-01-01`, `${Y}-12-31`, 1, 999999999])),
    genelAcik: L('kaynak sira etiket', [['Fatura', '1', 'Teslimat notu'], ['Fatura', '2', 'Ödeme notu'], ['Sipariş', '1', 'Paketleme notu']]),
    istisna: L('kod ad', [['301', 'Mal ihracatı'], ['302', 'Hizmet ihracatı'], ['351', 'Diğer istisna']]),
    acikSablon: L('ad kaynak metin', [['Fatura muhasebe açıklaması', 'Fatura', '{belgeNo} · {cari}'], ['Tahsilat açıklaması', 'Finans', '{cari} {tarih} tahsilatı']]),
    sicil: L('kod ad isyeri unvan bas bit tel', [['001', 'Çiğdem Ürgen', 'ZDTEST', 'SATIS', `${Y - 3}-02-01`, '', ''], ['002', 'Ahmet Yılmaz', 'ZDTEST', 'SATIS', `${Y - 2}-06-15`, '', ''], ['003', 'Mert Kaya', 'ZDTEST', 'SATINALMA', `${Y - 1}-09-01`, '', '']]),
    ekYardim: L('sayfa baslik metin', [['Finans Fişleri', 'Tahsilat nasıl girilir?', 'Tahsilat düğmesine basın, cariyi ve tutarı yazın. Açık faturalar eskiden yeniye kapanır.']]),
    dilEtiket: L('anahtar dil metin', [['Kaydet', 'EN', 'Save'], ['Vazgeç', 'EN', 'Cancel'], ['Fatura', 'EN', 'Invoice']]),
    ticaretSicil: L('kod ad il', [['IST', 'İstanbul Ticaret Sicili Müdürlüğü', 'İstanbul'], ['ANK', 'Ankara Ticaret Sicili Müdürlüğü', 'Ankara']]),
    nace: L('kod ad', [['32.12', 'Mücevher ve benzeri eşyaların imalatı'], ['47.77', 'Saat ve mücevher perakende ticareti']]), kimlikTur: L('kod ad', [['TCKN', 'TC kimlik kartı'], ['PSP', 'Pasaport'], ['YKN', 'Yabancı kimlik']]),
    raporTanim: L('ad modul sahip', [['Aylık satış özeti', 'Fatura', 'CURGEN'], ['Tahsilat takibi', 'Finans', 'AYILMAZ']]),
    eKullanici: L('belge isyeri tip adres mail', [['e-Fatura / e-Arşiv', 'ZDTEST', 'Canlı', 'https://efatura.ornek.example', true], ['e-İrsaliye', 'ZDTEST', 'Canlı', 'https://eirsaliye.ornek.example', true], ['e-Müstahsil', 'ZDTEST', 'Test', 'https://emustahsil.ornek.example', false]]),
    eNumara: L('belge isyeri hareket seri yil sonNo', [['e-Fatura', 'ZDTEST', '', 'FTS', String(Y), 118], ['e-Arşiv', 'ZDTEST', '', 'ARS', String(Y), 0], ['e-İrsaliye', 'ZDTEST', '', 'ZDI', String(Y), 48], ['e-Müstahsil', 'ZDTEST', '', 'MSB', String(Y), 48]]),
    eDizayn: L('belge isyeri cari dosya', [['e-Fatura', 'ZDTEST', '', 'genel-fatura.xslt'], ['e-Fatura', 'ZDTEST', '120 2 001', 'ihracat-fatura.xslt'], ['e-İrsaliye', 'ZDTEST', '', 'genel-irsaliye.xslt']]),
    eSablon: L('yon belge cari hedef kaynak', [['Gönderim', 'e-Fatura', '', 'Note', 'Fatura açıklaması'], ['Gönderim', 'e-Fatura', '120 1 006', 'OrderReference', 'Müşteri sipariş no'], ['Alım', 'e-Fatura', '320 1 001', 'Stok kodu', 'Satıcının ürün kodu']]),
    stokBirlestir: L('cari stok ozellik fiyat', [['', true, false, false], ['120 1 006', true, true, false]]),
    uyari: L('ad kosul kime kanal saat', [['Vadesi geçen alacaklar', 'Vadesi geçen satış faturası varsa', 'CURGEN', 'E-posta', '09:00'], ['Stok azaldı', 'Stok en az miktarın altına düşerse', 'MKAYA', 'Uygulama', '08:30']]),
    kategoriEtiket: L('kaynak sira etiket', [['Stok', '1', 'Ürün ailesi'], ['Stok', '2', 'Sezon'], ['Cari', '1', 'Bölge']]), kategori: L('kaynak sira kod ad', [['Stok', '1', 'TAKI', 'Takı'], ['Stok', '1', 'AKS', 'Aksesuar'], ['Cari', '1', 'MRM', 'Marmara'], ['Cari', '1', 'EGE', 'Ege']]),
    profil: L('kod ad yetki', [['YONETICI', 'Yönetici', {}], ['SATIS', 'Satış ekibi', { Muhasebe: 'Yok', Finans: 'Görüntüle', Sistem: 'Yok', Stok: 'Görüntüle' }], ['MUHASEBE', 'Muhasebe', { Sistem: 'Yok', Satış: 'Görüntüle', Satınalma: 'Görüntüle' }]]),
    kullanici: L('kod ad mail tel profil son', [['CURGEN', 'Çiğdem Ürgen', 'cigdem@zdtest.example', '', 'YONETICI', `${gun(0)} 08:52`], ['AYILMAZ', 'Ahmet Yılmaz', 'ahmet@zdtest.example', '', 'SATIS', `${gun(-1)} 17:20`], ['EDEMIR', 'Elif Demir', 'elif@zdtest.example', '', 'SATIS', `${gun(-3)} 11:05`], ['MKAYA', 'Mert Kaya', 'mert@zdtest.example', '', 'MUHASEBE', `${gun(-1)} 18:02`]]),
    isyeriProfil: L('kullanici isyeri profil', [['CURGEN', 'ZDTEST', 'YONETICI'], ['CURGEN', 'UYUM01', 'YONETICI'], ['AYILMAZ', 'ZDTEST', 'SATIS']]),
    alanYetki: L('ekran alan profil yetki', [['Satış Siparişi', 'Birim fiyat', 'SATIS', 'Görüntüle'], ['Cari Kart', 'Risk grubu', 'SATIS', 'Gizli']]), ekranKontrol: L('ekran alan islec deger mesaj tur', [['Satış Siparişi', 'İskonto', 'şundan büyükse', '50', 'İskonto %50’den fazla, yöneticinize danışın', 'Uyar']]), zorunluAlan: L('ekran alan firma', [['Cari Kart', 'Vergi / TC kimlik no', 'ZDTEST'], ['Satış Siparişi', 'Satış temsilcisi', 'ZDTEST']]),
    veriYetki: L('profil kaynak kosul deger', [['SATIS', 'Cari', 'Temsilci', 'Kendisi'], ['MUHASEBE', 'Fatura', 'İşyeri', 'ZDTEST']]),
    sms: L('ad kullanici baslik adres', [['Örnek SMS servisi', 'zdtest', 'ZDTEST', 'https://sms.ornek.example']]), apiYetki: L('kullanici ad kapsam bit', [['CURGEN', 'E-ticaret bağlantısı', 'Stok ve sipariş', `${Y + 1}-12-31`]]),
    arkaPlan: L('ad siklik saat son durum', [['TCMB kur aktarımı', 'Her gün', '16:00', `${gun(-1)} 16:00`, 'Tamamlandı'], ['e-Fatura durum sorgulama', 'Saatte bir', '', `${gun(0)} 09:00`, 'Tamamlandı'], ['Banka hareketlerini getir', 'Her gün', '08:00', `${gun(0)} 08:00`, 'Tamamlandı']]),
    sonIslem: L('duzey kime moduller', [['Firma', 'ZDTEST', {}], ['İşyeri', 'ZDTEST', {}], ['Kullanıcı', 'CURGEN', {}]]),
  });
  /* ---------- Modül parametreleri ----------
     { modül: [{ k, ad, t: 'sw'|'sec', ops, def, not }] }; * işaretli olanlar ekranlarda uygulanır */
  const UE = ['Uyar', 'Engelle', 'Kontrol etme'], sw = (k, ad, def = false, not = '') => ({ k, ad, t: 'sw', def, not }), sec = (k, ad, ops, def = ops[0], not = '') => ({ k, ad, t: 'sec', ops, def, not });
  const PARAM = {
    'Muhasebe / Finans': [sw('muh.donemAc', 'Kilitli döneme kayıt uyarısı göster', true), sec('muh.kasaEksi', 'Kasa eksiye düşerse', ['Kasa tanımındaki gibi', 'Engelle', 'Uyar']), sw('muh.enfZor', 'Altın, gümüş alım satımı ya da imalatı yapıyoruz', false, 'Bu işletmeler 2025–2027 yıllarında da enflasyon düzeltmesi yapmaya devam eder'), sw('muh.otoEsle', 'Tahsilat ve ödemeleri açık belgelere otomatik eşle', true, 'Finans fişi formundaki seçeneğin ilk değeri')],
    'Çek / Senet': [sec('cek.limit', 'Keşideci kabul limiti aşılırsa', UE), sw('cek.seri', 'Aynı seri numarasını engelle', true)],
    Cari: [sec('cari.vkn', 'Aynı vergi numarası girilirse', ['Engelle', 'Uyar', 'İzin ver'], 'Engelle', 'Cari kart formunda uygulanır'), sec('cari.tckn', 'Aynı TC kimlik numarası girilirse', ['Engelle', 'Uyar', 'İzin ver'])],
    Risk: [sw('risk.siparis', 'Satış siparişinde risk limitini kontrol et', true, 'Sipariş formunda uygulanır; limit aşılırsa carinin risk tanımındaki davranış geçerlidir'), sw('risk.teklif', 'Teklifte risk limitini kontrol et'), sw('risk.irsaliye', 'İrsaliyede risk limitini kontrol et', true), sw('risk.fatura', 'Faturada risk limitini kontrol et', true)],
    Stok: [sec('stok.maliyet', 'Maliyet yöntemi', ['Ağırlıklı ortalama', 'Hareketli ortalama', 'FIFO']), sec('stok.eksi', 'Stok eksiye düşerse', ['Depo tanımındaki gibi', ...UE]), sw('stok.kit', 'Kit hareketinde bileşen miktarı değişebilsin', false, 'Stok kit hareketi formunda uygulanır')],
    'Fiyat / Ödeme': [sw('fiyat.oto', 'Satışta fiyatı listeden otomatik getir', true), sec('fiyat.basamak', 'Birim fiyat ondalık basamağı', ['2', '3', '4'])],
    'Satış Siparişi': [sw('ssp.teslim', 'Sevk edilen siparişte teslim tarihi değişebilsin'), sw('ssp.zorunlu', 'Teslim tarihi zorunlu', false, 'Satış siparişi formunda uygulanır'), sw('ssp.sevkZor', 'Sevk tarihi zorunlu', false, 'Satış siparişi formunda uygulanır'), sw('ssp.neden', 'Sipariş kapatmada neden zorunlu', true), sec('ssp.ayniNo', 'Aynı müşteri sipariş no girilirse', ['Uyar', 'Engelle', 'İzin ver'])],
    Satınalma: [sw('sas.neden', 'Sipariş kapatmada neden zorunlu', true), sw('sas.teslim', 'Teslim alınan siparişte teslim tarihi değişebilsin'), sw('atk.miktar', 'Aynı referanstaki tekliflerde farklı miktara izin ver'), sw('atk.asim', 'Teklif miktarı talebi aşabilsin')],
    'İrsaliye / Fatura': [sw('irs.duzelt', 'Siparişten gelen irsaliye düzeltilebilsin', true), sw('fat.duzelt', 'İrsaliyeden gelen fatura düzeltilebilsin', true), sw('fat.tatil', 'Vade tatil gününe gelirse uyar', true), sec('irs.sure', 'İrsaliye en geç kaç günde faturalansın', ['Sınırsız', '7', '10', '30']), sw('irs.ay', 'Ay atlayan irsaliye faturalanmasın', false, 'Fatura ve toplu faturalandırmada uygulanır'), sw('irs.yil', 'Yıl atlayan irsaliye faturalanmasın', false, 'Fatura ve toplu faturalandırmada uygulanır'), sw('fat.vade', 'Toplu faturalandırmada vade tarihi girilebilsin', true, 'Kapalıysa vade irsaliyeden gelir')],
    'Dış Ticaret': [sec('dis.kur', 'İthalat kur tipi', ['Döviz Satış', 'Döviz Alış', 'Efektif Satış', 'Efektif Alış'], undefined, 'Fatura tipi İthalat olan kod seçilince gelir'), sec('dis.ihKur', 'İhracat kur tipi', ['Döviz Alış', 'Döviz Satış', 'Efektif Alış', 'Efektif Satış'], undefined, 'Fatura tipi İhracat olan kod seçilince gelir'), sw('dis.irssiz', 'İrsaliye olmadan ihracat faturası kesilebilsin', true), sw('dis.once', 'İhracat fatura tarihi irsaliyeden önce olabilsin'), sec('dis.pay', 'Masraf paylaştırma', ['Tutara göre', 'Miktara göre', 'Ağırlığa göre'])],
    Kredi: [sw('kredi.kist', 'Yıl sonunda işlemiş faiz için muhasebe fişi oluştur')],
    Üretim: [sec('uretim.sure', 'Temel süre birimi', ['Dakika', 'Saat', 'Saniye']), sw('uretim.degisiklik', 'Mühendislik değişiklik kaydı zorunlu')],
    Güvenlik: [sec('guv.uzunluk', 'En kısa şifre uzunluğu', ['8', '10', '12'], '10'), sec('guv.sure', 'Şifre değiştirme süresi', ['Süresiz', '90 gün', '180 gün']), sw('guv.iki', 'İki adımlı doğrulama zorunlu', true), sec('guv.kilit', 'Hatalı girişte kilitle', ['3 deneme', '5 deneme', '10 deneme'], '5 deneme'), sec('guv.oturum', 'Boşta kalan oturumu kapat', ['15 dakika', '30 dakika', '60 dakika'], '30 dakika')],
    Genel: [sec('gen.miktar', 'Miktar ondalık basamağı', ['2', '3', '4']), sec('gen.kur', 'Kur ondalık basamağı', ['4', '5', '6']), sw('gen.kategori', 'Kategori kodları hiyerarşik olsun', true)],
  };
  // Ekranlarda henüz karşılığı olmayan parametreler açıkça belirtilir
  ['muh.donemAc', 'atk.miktar', 'fiyat.basamak', 'dis.pay', 'kredi.kist', 'uretim.sure', 'uretim.degisiklik', 'guv.sure', 'guv.iki', 'guv.kilit', 'guv.oturum', 'gen.miktar', 'gen.kur', 'gen.kategori'].forEach((k) => { const p = Object.values(PARAM).flat().find((x) => x.k === k); if (p) p.not = [p.not, 'Bu prototipte yalnız kaydedilir, ekranları değiştirmez'].filter(Boolean).join('. '); });
  const PK = 'girus.param.v1', TUM = Object.values(PARAM).flat(), param = (k) => { const d = O.read(PK, {}); return k in d ? d[k] : (TUM.find((p) => p.k === k) || {}).def; };
  // Uygulamanın kullandığı kur: en yeni "Döviz Satış" satırları
  function sonKur() { const m = { TRY: 1 }; T.load('kur').filter((r) => r.tip === 'Döviz Satış').sort((a, b) => a.tarih.localeCompare(b.tarih)).forEach((r) => { m[r.doviz] = r.kur; }); return { EUR: 38.6215, USD: 35.184, ...m }; }
  /* ---------- Firma, işyeri ve kullanıcı kuralları ---------- */
  const BEN = 'CURGEN', FIRMA0 = { kisi: 'T', sirket: 'Anonim şirket', defter: 'Bilanço esası', plan: 'Tek Düzen Hesap Planı', bas: '2020-01-01', bit: '2999-12-31', ileriMuh: true, kmZor: false }, ISYERI0 = { ef: '2020-01-01', ea: '2020-01-01', ei: '2020-01-01', em: '2020-01-01' };
  const firma = (kod = 'ZDTEST') => ({ ...FIRMA0, ...(T.load('firma').find((r) => r.kod === kod) || { kod, ad: 'ZD TEST FİRMASI' }) });
  // İşyerinde boş bırakılan vergi, adres ve iletişim bilgisi firmadan gelir
  const isyeri = (kod = 'ZDTEST') => { const i = T.load('isyeri').find((r) => r.kod === kod) || { kod, ad: kod }, f = firma(i.firma || 'ZDTEST'), o = { ...ISYERI0, ...i }; ['unvan', 'vkn', 'vd', 'adres', 'il', 'ilce', 'tel', 'mail', 'web', 'mersis'].forEach((k) => { if (!o[k]) o[k] = f[k] || ''; }); o.unvan = o.unvan || f.ad; return o; };
  // Belge tarihi: firma çalışma dönemi, son işlem tarihi ve ileri tarih kuralı. Uygunsa boş döner
  function tarihKural(modul, t, isy = 'ZDTEST') {
    if (!t) return ''; const f = firma((T.load('isyeri').find((r) => r.kod === isy) || {}).firma || 'ZDTEST'), d = O.fmtDate; if (t < f.bas) return `Firmanın çalışma dönemi ${d(f.bas)} tarihinde başlıyor`; if (f.bit && t > f.bit) return `Firmanın çalışma dönemi ${d(f.bit)} tarihinde bitiyor`;
    const s = sonIslem(modul, isy); if (s && t <= s) return `${d(s)} ve öncesine kayıt kapalı (son işlem tarihi)`; if (t > O.today() && (T.load('sonIslem').some((r) => r.aktif !== false && r.duzey === 'Firma' && r.kime === f.kod && r.ileri) || (modul === 'Muhasebe' && !f.ileriMuh))) return 'İleri tarihli kayıt kapalı'; return '';
  }
  // Son işlem tarihi: önce kullanıcıya, yoksa işyerine, o da yoksa firmaya verilen tarih geçerlidir
  const sonIslem = (modul, isy = 'ZDTEST') => { const f = (T.load('isyeri').find((r) => r.kod === isy) || {}).firma || 'ZDTEST', b = (dz, k) => { const r = T.load('sonIslem').find((x) => x.aktif !== false && x.duzey === dz && x.kime === k); return (r && (r.moduller || {})[modul]) || ''; }; return b('Kullanıcı', BEN) || b('İşyeri', isy) || b('Firma', f); };
  /* ---------- Tanımların belgelerde kullanılması ---------- */
  // Belge Numara Tanım: tarihe uyan seri ve aralıktan sıradaki numara. Aralık dolduysa boş döner; tanım yoksa program serisi kullanılır
  function numara(kaynak, seri0, tarih, nolar) {
    const t = tarih || O.today(), y = t.slice(0, 4), sira = (s) => nolar.filter((n) => String(n).startsWith(s + y)).reduce((m, n) => Math.max(m, +String(n).slice(s.length + 4) || 0), 0), yaz = (s, n) => `${s}${y}${String(n).padStart(9, '0')}`;
    const L1 = T.load('belgeNo').filter((r) => r.aktif !== false && r.kaynak === kaynak && r.isyeri === 'ZDTEST' && r.bas <= t && t <= r.bit); if (!L1.length) return yaz(seri0, sira(seri0) + 1);
    for (const r of L1) { const n = Math.max(sira(r.seri), (+r.ilk || 1) - 1) + 1; if (n <= (+r.son || 999999999)) return yaz(r.seri, n); } return '';
  }
  // Zorunlu Alan Tanım: ekran → [alan kimliği, ad]
  const SIPA = [['temsilci', 'Satış temsilcisi'], ['teslim', 'Teslim tarihi'], ['odemePlan', 'Ödeme planı'], ['odemeSekli', 'Ödeme şekli'], ['teslimSekli', 'Teslim şekli'], ['yetkili', 'Yetkili'], ['karsiNo', 'Karşı taraf sipariş no'], ['acik', 'Açıklama']], FATA = [['satisTemsilcisi', 'Satış temsilcisi'], ['odemePlani', 'Ödeme planı'], ['odemeSekli', 'Ödeme şekli'], ['teslimSekli', 'Teslim şekli'], ['vergiNo', 'Vergi no'], ['sevkAdres1', 'Sevk adresi'], ['ozelKod1', 'Özel kod']];
  const ZORUNLU = { 'Cari Kart': [['vkn', 'Vergi / TC kimlik no'], ['vd', 'Vergi dairesi'], ['grup', 'Cari grubu'], ['adres', 'Adres'], ['il', 'İl'], ['tel', 'Telefon'], ['mail', 'E-posta'], ['odeme', 'Ödeme planı'], ['temsilci', 'Temsilci']], 'Stok Kartı': [['kategori', 'Kategori'], ['marka', 'Marka'], ['uretici', 'Üretici kodu'], ['gtip', 'GTİP no'], ['ent', 'Muhasebe hesabı'], ['fiyatGrup', 'Fiyat grubu'], ['maliyet', 'Kart maliyeti'], ['netAg', 'Net ağırlık']], 'Satış Siparişi': SIPA, 'Satınalma Siparişi': SIPA, Fatura: FATA, İrsaliye: FATA };
  const zorunlu = (ekran) => { const kap = new Set(yetkiler(ekran).map((x) => x.id)); return zorunluL(ekran).filter(([id]) => !kap.has(id)); };
  const zorunluL = (ekran) => T.load('zorunluAlan').filter((r) => r.aktif !== false && r.ekran === ekran).map((r) => (ZORUNLU[ekran] || []).find((x) => x[1] === r.alan)).filter(Boolean).filter(([id]) => document.getElementById(id));
  const zorunluIsaret = (ekran) => zorunlu(ekran).forEach(([id]) => { const l = document.querySelector(`label[for="${id}"]`); if (l) { l.classList.add('is-required'); l.title = 'Zorunlu Alan Tanım ekranında zorunlu yapıldı'; } });
  // Boş kalan ilk zorunlu alan: [id, ad]
  const zorunluEksik = (ekran) => zorunlu(ekran).find(([id]) => { const v = document.getElementById(id).value.trim(); return !v || v === '0'; });
  /* Alan Bazlı Yetki: kullanıcının profiline göre alan gizlenir ya da kilitlenir. Satır alanları seçiciyle bulunur */
  const SATIRA = [['[data-f="price"]', 'Birim fiyat'], ['[data-f="isk"], [data-f="disc"]', 'İskonto']], YETKIA = { ...ZORUNLU, 'Cari Kart': [...ZORUNLU['Cari Kart'], ['riskGrup', 'Risk grubu'], ['fiyatG', 'Fiyat grubu'], ['muh', 'Muhasebe hesabı'], ['kara', 'Kara liste']], 'Stok Kartı': [...ZORUNLU['Stok Kartı'], ['entS', 'Entegrasyon kodu']], 'Satış Siparişi': [...SIPA, ...SATIRA], 'Satınalma Siparişi': [...SIPA, ...SATIRA], Fatura: [...FATA, ...SATIRA], İrsaliye: [...FATA, ...SATIRA] };
  // Geçerli profil: denenen profil, yoksa işyerine verilen, o da yoksa kullanıcının profili
  const profilGercek = () => (T.load('isyeriProfil').find((r) => r.aktif !== false && r.kullanici === BEN && r.isyeri === 'ZDTEST') || {}).profil || (T.load('kullanici').find((r) => r.kod === BEN) || {}).profil || '';
  const profilim = () => { const d = O.read('girus.profilDene', ''); return d && T.load('profil').some((r) => r.kod === d) ? d : profilGercek(); };
  /* Veri Yetki: profilin görebileceği kayıtlar. Aynı türde farklı ölçütler birlikte aranır; aynı ölçütün değerlerinden biri yeterlidir.
     Bilgisi olmayan satırlar (ör. gruplanmış rapor) gizlenmez */
  const VERIK = [['Cari', /^(cari-|firma-cari|aktivite|risk-limit)/], ['Fatura', /^(fatura|irsaliye|rapor-(fatura|irsaliye)|toplu-fatura|matbuu-(fatura|irsaliye))/], ['Sipariş', /^(satis-|alis-|siparis-|musteri-siparis|teklif-)/], ['Stok', /^(stok-|depo-)/], ['Finans', /^(finans-|kasa-|banka|cek-)/]];
  let cariH = null; const cariBul = (k) => { if (!cariH) cariH = new Map(T.load('cari').map((c) => [c.kod, c])); return cariH.get(k); };
  function veriGor(kaynak) {
    const l = T.load('veriYetki').filter((r) => r.aktif !== false && r.kaynak === kaynak && r.profil === profilim()); if (!l.length) return null; const G = {}; l.forEach((r) => (G[r.kosul] = G[r.kosul] || []).push(r.deger === 'Kendisi' ? BEN : r.deger)); cariH = null;
    return (r) => Object.entries(G).every(([k, D]) => {
      const c = cariBul(r.cari || (/^(120|320) /.test(r.kod || '') ? r.kod : '')), f = r.form || {}, v = k === 'İşyeri' ? [r.isyeri] : k === 'Temsilci' ? [r.temsilci || f.satisTemsilcisi || (c && (c.temsilci || '-'))] : k === 'Depo' ? [r.depo, r.depot, ...(r.lines || []).map((x) => x.depot)] : [f.ozelKod1 || r.ozelKod || (c && c.ozelKod)], d = v.filter(Boolean);
      return !d.length || d.some((x) => D.includes(x));
    });
  }
  const SAYFA = location.pathname.split('/').pop(), CKOD = /^(120|320) /;
  // Göremediği carinin belgeleri de görünmez; satırda cari kodu yoksa karışılmaz
  const cariSart = () => { const g = veriGor('Cari'); return g ? (r) => { const c = r.cari || (r.poz && r.grup ? (r.grup === 'ALINAN' ? r.giris : r.cikis) : ''); const K = [c, ...(r.cari ? [] : r.lines && r.lines[0] && 'hesap' in r.lines[0] ? r.lines.map((l) => l.hesap) : r.cekler ? [r.hesap] : [])]; return K.every((k) => !CKOD.test(k || '') || g({ cari: k })); } : null; };
  // Stok hareketinde satır kalır (miktar bakiyesi bozulmasın), yalnız cari ve fiyat bilgisi kapatılır
  const cariGizle = (l) => { const g = cariSart(); return g ? l.map((r) => (g(r) ? r : { ...r, cari: '', cariAd: 'Yetkiniz dışında', price: null, tutar: null })) : l; };
  // Çekin carisi: alınanda veren, verilende alan
  const gorCek = (l) => { const g = cariSart(); return g ? l.filter(g) : l; };
  const veriSuz = (l, sayfa = SAYFA) => { if (!Array.isArray(l)) return l; if (/^(stok-ekstresi|genel-hareket)/.test(sayfa)) return cariGizle(l); if (/^(beyan-|mizan|muavin|yevmiye|defter-|muhasebe-|e-defter|cari-karti)/.test(sayfa)) return l; const k = VERIK.find((x) => x[1].test(sayfa)), g = [k && veriGor(k[0]), cariSart()].filter(Boolean); return g.length ? l.filter((r) => g.every((x) => x(r))) : l; };
  const gorCariler = () => { const g = veriGor('Cari'), l = T.load('cari'); return g ? l.filter((c) => g({ cari: c.kod })) : l; };
  /* Rapor ve özet sayfaları: toplamlar da yalnız görülebilen belgelerden hesaplanır. Belge okuma işlevleri bu sayfalarda süzülür;
     sayfada kayıt yapılırsa gizli belgeler korunur */
  const RAPORS = /^(rapor-|siparis-(listesi|kalem)|stok-siparis|musteri-siparis|yapilan-sevkler|teklif-(listesi|kalem)|genel-bakis|hizmet-izleme|kar-merkezi-izleme|fatura-fiyat-izleme|dinamik-liste|stok-izleme|cari-izleme|nakit-akis|cari-(bakiye|vade|risk|ekstre)|vade-farki|cek-(rapor|hareket|senet)|satilan-mal-maliyeti|siparis-sevk|mal-(sevk|kabul)|toplu-fatura|(satis|alis)-(siparis|teklif)-kapama)/;
  function raporSuz() {
    if (!RAPORS.test(SAYFA)) return; let var1 = false;
    [['FATURA', 'Fatura'], ['IRSALIYE', 'Fatura'], ['MUSTAHSIL', 'Fatura'], ['SMM', 'Fatura'], ['SIPARIS', 'Sipariş'], ['ALISSIPARIS', 'Sipariş'], ['SATISTEKLIF', 'Sipariş'], ['ALISTEKLIF', 'Sipariş']].forEach(([ad, kay]) => {
      const D = window[ad]; if (!D || D._tam) return; const g = [veriGor(kay), cariSart()].filter(Boolean); if (!g.length) return; var1 = true; const uy = (r) => g.every((x) => x(r)), yaz = D.save;
      D._tam = D.load; D.load = () => D._tam().filter(uy); if (yaz) D.save = (l) => { const m = new Map(l.map((r) => [r.id, r])), t = D._tam(), id = new Set(t.map((r) => r.id)); yaz([...t.filter((r) => !uy(r) || m.has(r.id)).map((r) => (uy(r) ? m.get(r.id) : r)), ...l.filter((r) => !id.has(r.id))]); };
    });
    if ((var1 || veriGor('Cari')) && !document.querySelector('.yetki-not')) addEventListener('load', () => setTimeout(() => { const h = document.querySelector('.page .page-head'); if (h && !document.querySelector('.yetki-not')) h.insertAdjacentHTML('afterend', '<p class="yetki-not">Veri yetkiniz nedeniyle yalnız görebildiğiniz carilerin ve belgelerin kayıtları ve toplamları gösteriliyor.</p>'); }, 30), { once: true });
  }
  function yetkiYenile() { const p = T.load('profil').find((r) => r.kod === profilim()), k = profilim() !== profilGercek(); if (window.YETKI) window.YETKI.uygula({ ...((p && p.yetki) || {}), _ad: p ? p.ad : '', ...(k ? { _dene: true } : {}) }); }
  const secici = (id) => (/^\[/.test(id) ? id.split(', ') : [`#${id}`]).map((x) => `#page ${x}`).join(', ');
  const yetkiler = (ekran) => T.load('alanYetki').filter((r) => r.aktif !== false && r.ekran === ekran && r.profil === profilim() && r.yetki !== 'Düzenle').map((r) => { const a = (YETKIA[ekran] || []).find((x) => x[1] === r.alan); return a && { id: a[0], ad: a[1], gizli: r.yetki === 'Gizli' }; }).filter(Boolean);
  function yetkiUygula(ekran) {
    const l = yetkiler(ekran); if (!l.length) return; const st = document.createElement('style'), kl = l.map((x) => secici(x.id)).join(', ');
    st.textContent = l.map((x) => { const s = secici(x.id); return x.gizli ? (/^\[/.test(x.id) ? `${s} { visibility: hidden; }` : `#page .frow:has(#${x.id}), #page label[for="${x.id}"], #page :is(.select, .input-group):has(> #${x.id}), ${s} { display: none; }`) : `${s} { pointer-events: none; background: var(--gray-100) !important; color: var(--gray-600); } #page .input-group:has(> #${/^\[/.test(x.id) ? 'yok' : x.id}) button { display: none; }`; }).join('\n'); document.head.appendChild(st);
    const dur = (e) => { if (e.target.matches && e.target.matches(kl)) { e.preventDefault(); e.stopPropagation(); e.target.blur(); O.toast('Bu alanı değiştirme yetkiniz yok (alan bazlı yetki)', 'error'); } }; ['beforeinput', 'mousedown', 'paste'].forEach((t) => document.addEventListener(t, dur, true)); document.addEventListener('keydown', (e) => { if (e.key !== 'Tab') dur(e); }, true);
  }
  /* Ekran Kontrolü: kullanıcının yazdığı kural kaydederken çalışır. Satır alanlarında herhangi bir satır uyarsa kural tutar */
  const KONTROLA = { ...YETKIA, Fatura: [...YETKIA.Fatura, ['#tGenel', 'Genel toplam']], İrsaliye: [...YETKIA.İrsaliye, ['#tGenel', 'Genel toplam']] }, KOSUL = ['boşsa', 'şundan büyükse', 'şundan küçükse', 'şuna eşitse', 'şunu içeriyorsa'];
  const say1 = (v) => O.parseNum(String(v).replace(/[^\d.,-]/g, '')) || 0;
  function tutar(k, v) { const bosMu = !String(v).trim(), n = O.norm(v), d = O.norm(k.deger || ''); return k.islec === 'boşsa' ? bosMu : bosMu ? false : k.islec === 'şundan büyükse' ? say1(v) > say1(k.deger) : k.islec === 'şundan küçükse' ? say1(v) < say1(k.deger) : k.islec === 'şuna eşitse' ? n === d || (/^[\d.,]+$/.test(k.deger || '') && say1(v) === say1(k.deger)) : n.includes(d); }
  function kontrolEt(ekran) {
    const o = { uyar: [] }; T.load('ekranKontrol').filter((k) => k.aktif !== false && k.ekran === ekran && k.islec).forEach((k) => { const a = (KONTROLA[ekran] || []).find((x) => x[1] === k.alan); if (!a) return; const el = [...document.querySelectorAll(/^[[#]/.test(a[0]) ? a[0].split(', ').map((x) => (x[0] === '#' ? x : `#page ${x}`)).join(', ') : `#${a[0]}`)].find((e) => tutar(k, e.type === 'checkbox' ? (e.checked ? 'Evet' : '') : e.value ?? e.textContent)); if (!el) return; if (k.tur === 'Engelle') o.hata = o.hata || { el, m: k.mesaj }; else o.uyar.push(k.mesaj); }); return o;
  }
  // Kaydetmeden önce: zorunlu alanlar ve engelleyen kontroller. Uyarılar kayıttan sonra gösterilir
  function formKural(ekran) {
    const z = zorunluEksik(ekran); if (z) return { el: document.getElementById(z[0]), m: `${z[1]} zorunlu` }; const k = kontrolEt(ekran); if (k.hata) return k.hata;
    if (k.uyar.length) setTimeout(() => O.toast(`Uyarı: ${k.uyar.join(' · ')}`, 'error'), 2700); return null;
  }
  // Vergi Tanım'daki KDV oranları (büyükten küçüğe)
  const kdvler = () => { const l = [...new Set(T.load('vergi').filter((v) => v.aktif !== false && v.tip === 'KDV').map((v) => +v.oran))].sort((a, b) => b - a); return l.length ? l : [20, 10, 1, 0]; };
  // Çalışma takvimi: hafta sonu, tatil ya da elle değiştirilmiş gün
  function tatilAdi(d) {
    const k = T.load('takvimTip')[0] || {}, o = O.read('girus.takvim.v1', {})[`${k.kod}|${d}`]; if (o) return o === 'İ' ? '' : 'tatil';
    const t = T.load('tatil').find((x) => x.aktif !== false && (x.tur === 'Her yıl' ? x.gun === d.slice(5) : d >= x.bas && d <= (x.bit || x.bas))), g = new Date(`${d}T12:00:00`).getDay(); return t ? t.ad : g === 0 || (g === 6 && !k.cumartesi) ? 'hafta sonu' : '';
  }
  const MODUL = ['Muhasebe', 'Kasa', 'Banka', 'Çek/Senet', 'Cari', 'Stok', 'Fatura', 'İrsaliye', 'Satış Siparişi', 'Satınalma Siparişi'];
  Object.assign(T, { firma, isyeri, FIRMA0, ISYERI0, tarihKural, YETKIA, KONTROLA, KOSUL, profilim, profilGercek, veriGor, veriSuz, gorCariler, gorCek, cariGizle, raporSuz, yetkiYenile, yetkiUygula, formKural, numara, ZORUNLU, zorunlu, zorunluIsaret, zorunluEksik, kdvler, tatilAdi, PARAM, PK, param, sonKur, sonIslem, MODUL, isyerleri: () => T.load('isyeri').filter((r) => r.aktif !== false).map((r) => ({ v: r.kod, n: r.ad })) });
  // Hareket kodu adları tanımdan değişebilir
  [['Fatura', F], ['İrsaliye', I], ['Satış Siparişi', S]].forEach(([m, D]) => { if (D) T.load('hareketKod').filter((r) => r.modul === m && (r.kod in D.HAREKET || (r.aktif !== false && /^(FTS-1|FTA-2|IRS-[12])\d\d(-|$)/.test(r.kod)))).forEach((r) => { D.HAREKET[r.kod] = r.ad; }); });
  yetkiYenile(); raporSuz();
})();
