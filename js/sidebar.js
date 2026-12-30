/* =========================================================
   girus · Sol menü (ortak)
   Daraltılmış: yalnız modül ikonları. Açık: eski girusTİCARİ menü ağacı,
   arama kutusu ve alt menüler. Prototipte hazır olan ekranlar bağlantılı;
   diğerleri tıklanınca "henüz yok" bildirimi verir.
   Açık/kapalı durumu ve açık gruplar tarayıcıda hatırlanır.
   ========================================================= */
(() => {
  const MENU = [
    { t: 'Genel Bakış', ic: 'home', href: 'genel-bakis.html' },
    { t: 'Hızlı Bilgi İzleme', ic: 'chart', items: [
      { t: 'Cari İzleme', href: 'cari-izleme.html' },
      { t: 'Kasa İzleme', href: 'kasa-izleme.html' },
      { t: 'Banka İzleme', href: 'banka-izleme.html' },
      { t: 'Çek/Senet İzleme', href: 'cek-senet-izleme.html' },
      { t: 'Muhasebe İzleme', href: 'muhasebe-izleme.html' },
      { t: 'Hizmet İzleme', href: 'hizmet-izleme.html' },
      { t: 'Ortalama Vade Hesaplama', href: 'ortalama-vade.html' },
      { t: 'Kâr Merkezi İzleme', href: 'kar-merkezi-izleme.html' },
      { t: 'Stok İzleme', href: 'stok-izleme.html' },
      { t: 'Seri İzleme', href: 'seri-izleme.html' },
      { t: 'Fatura Fiyat İzleme', href: 'fatura-fiyat-izleme.html' },
      { t: 'Kullanıcı Sorgu Listesi', href: 'kullanici-sorgu-listesi.html' },
    ] },
    { t: 'Stok Yönetimi', ic: 'box', items: [
      { t: 'Stok Hareket', href: 'stok-hareket.html' },
      { t: 'Stok Dönüştürme', href: 'stok-donusturme.html' },
      { t: 'Stok Kit Hareket', href: 'stok-kit.html' },
      { t: 'Seri Bilgileri', href: 'seri-bilgileri.html' },
      { t: 'Bağımsız Seri Giriş/Çıkış', href: 'seri-giris-cikis.html' },
      { t: 'Depo Sayımı', items: [
        { t: 'Depo Sayımı', href: 'depo-sayimi.html' },
        { t: 'Depo Sayımı Karşılaştırma', href: 'sayim-karsilastirma.html' },
      ] },
      { t: 'Fiyat Listesi', items: [
        { t: 'Fiyat Listesi İşlemleri', href: 'fiyat-listesi.html' },
        { t: 'Fiyat Listesi Kod Tanım', href: 'fiyat-listesi-kod.html' },
        { t: 'Cari Fiyat Grup Tanım', href: 'cari-fiyat-grup.html' },
        { t: 'Stok Fiyat Grup Tanım', href: 'stok-fiyat-grup.html' },
        { t: 'Firma Stok Kart Tanım', href: 'firma-stok-kart.html' },
        { t: 'Fiyat Koşul Tanım', href: 'fiyat-kosul.html' },
        { t: 'Hızlı Fiyat Tanım', href: 'hizli-fiyat.html' },
        { t: 'Toplu Özellik Fiyat Parametresi', href: 'ozellik-fiyat.html' },
      ] },
      { t: 'Stok Maliyetleme', items: [
        { t: 'Stok Maliyetlendirme İşlemleri', href: 'stok-maliyetlendirme.html' },
        { t: 'Stok Maliyetlerine Muhasebe Fişi Oluşturma', href: 'maliyet-muhasebe-fisi.html' },
        { t: 'Maliyet Log İzleme', href: 'maliyet-log.html' },
        { t: 'SMM Mahsubu Oluşturma', href: 'smm-mahsubu.html' },
        { t: 'Maliyet Dönem Başı ve Sonu İzleme', href: 'maliyet-donem.html' },
        { t: 'Firma Hareket Kodları Maliyet Durumu', href: 'hareket-maliyet.html' },
        { t: 'Stok Maliyet İzleme', href: 'stok-maliyet-izleme.html' },
        { t: 'Stok Miktar Kontrolü', href: 'stok-miktar-kontrol.html' },
        { t: 'Stok Dönüştürmelerine Muhasebe Fişi Oluşturma', href: 'donusum-muhasebe-fisi.html' },
        { t: 'Stok Fişi Hesap Kodu Düzenleme', href: 'stok-hesap-kodu.html' },
      ] },
      { t: 'Rapor', items: [
        { t: 'Fiziki Envanter Listesi', href: 'fiziki-envanter.html' },
        { t: 'Stok Ekstresi', href: 'stok-ekstresi.html' },
        { t: 'Genel Hareket Listesi', href: 'genel-hareket.html' },
        { t: 'Mali Envanter Listesi', href: 'mali-envanter.html' },
        { t: 'Satılan Malın Maliyeti', href: 'satilan-mal-maliyeti.html' },
        { t: 'Stok Devir Hızı', href: 'stok-devir-hizi.html' },
        { t: 'Negatif Stok Raporu', href: 'negatif-stok.html' },
        { t: 'Hareket Görmeyen Stoklar', href: 'hareketsiz-stok.html' },
      ] },
      { t: 'Sabit Tanımlar', items: [
        { t: 'Stok Kart Tanım', href: 'stok-kart.html', also: ['stok-karti.html'] },
        { t: 'Hizmet Kart', href: 'hizmet-kart.html' },
        { t: 'İşyeri Hizmet Kart Tanım', href: 'isyeri-hizmet-kart.html' },
        { t: 'Çapraz Stok Tanım', href: 'capraz-stok.html' },
        { t: 'Stok Kod Şablon Tanım', href: 'stok-kod-sablon.html' },
        { t: 'Depo Tanım', href: 'depo-tanim.html' },
        { t: 'Marka Tanım', href: 'marka-tanim.html' },
        { t: 'Parti Tanım', href: 'parti-tanim.html' },
        { t: 'Hizmet Grup Kart', href: 'hizmet-grup.html' },
        { t: 'Birim Tanım', href: 'birim-tanim.html' },
        { t: 'Birim Tip Tanım', href: 'birim-tip.html' },
        { t: 'Çapraz Stok Referans Tip Tanım', href: 'capraz-ref-tip.html' },
        { t: 'Hizmet Kart Toplu İşlemler', href: 'hizmet-kart-toplu.html' },
        { t: 'Ambalaj Tip Tanım', href: 'ambalaj-tip.html' },
        { t: 'Tedarik Tip Tanım', href: 'tedarik-tip.html' },
        { t: 'Stok Vade/İskonto Grup Tanım', href: 'vade-iskonto-grup.html' },
        { t: 'Stok Kartı Toplu İşlemler', href: 'stok-kart-toplu.html' },
        { t: 'İşyeri Stok Kart Tanım', href: 'isyeri-stok-kart.html' },
        { t: 'İşyeri Depo Stok Tanım', href: 'isyeri-depo-stok.html' },
        { t: 'Stok Tip Tanım', href: 'stok-tip.html' },
        { t: 'Firma Özellik Tanım', href: 'firma-ozellik.html' },
        { t: 'Özellik Tanım', href: 'ozellik-tanim.html' },
        { t: 'Özellik Etiket Tanım', href: 'ozellik-etiket.html' },
        { t: 'Model Tanım', href: 'model-tanim.html' },
        { t: 'Bağımsız Birim Kodu Tanım', href: 'bagimsiz-birim.html' },
        { t: 'Kullanılabilir Stok Tanımı', href: 'kullanilabilir-stok.html' },
      ] },
      { t: 'Barkod İşlemleri', items: [
        { t: 'Barkod Etiket Oluşturma', href: 'barkod-etiket.html' },
        { t: 'Barkod Parametre Tanım', href: 'barkod-parametre.html' },
        { t: 'Barkod Numara Şablon Tanım', href: 'barkod-numara-sablon.html' },
        { t: 'Barkod Yazdırma', href: 'barkod-yazdir.html' },
        { t: 'Terazi-Barkod Şablonu', href: 'terazi-barkod.html' },
      ] },
    ] },
    { t: 'İrsaliye-Fatura Yönetimi', ic: 'receipt', items: [
      { t: 'Mal Sevk/Kabul İşlemleri', href: 'mal-sevk.html' },
      { t: 'İrsaliye İşlemleri', href: 'irsaliye.html', also: ['irsaliye-giris.html'] },
      { t: 'Toplu Faturalandırma', href: 'toplu-fatura.html' },
      { t: 'Matbuu İrsaliye Dökümü', href: 'matbuu-irsaliye.html' },
      { t: 'Fatura İşlemleri', href: 'fatura.html', also: ['index.html'] },
      { t: 'Siparişten Toplu Sevk', href: 'siparis-sevk.html' },
      { t: 'Fatura İptal', href: 'fatura-iptal.html' },
      { t: 'Matbuu Fatura Dökümü', href: 'matbuu-fatura.html' },
      { t: 'Müstahsil Makbuz İşlemleri', href: 'mustahsil.html' },
      { t: 'Hızlı Müstahsil Girişi', href: 'hizli-mustahsil.html' },
      { t: 'SM Makbuz İşlemleri', href: 'sm-makbuz.html' },
      { t: 'Hızlı Satış Oluştur', href: 'hizli-satis.html' },
      { t: 'Dağıtım Anahtarı', href: 'dagitim-anahtari.html' },
      { t: 'e-Fatura / e-Arşiv Fatura', items: [
        { t: 'e-Fatura Gönderim', href: 'e-fatura-gonderim.html' },
        { t: 'e-Fatura Alım', href: 'e-fatura-alim.html' },
        { t: 'Alınan e-Faturalar', href: 'alinan-efaturalar.html' },
        { t: 'Alınan e-Fatura/Fatura Eşleme', href: 'efatura-esleme.html' },
        { t: 'Gönderim Durum Sorgulama', href: 'e-fatura-durum-sorgulama.html' },
        { t: 'e-Fatura Durum Listesi', href: 'rapor-efatura-durum.html' },
        { t: 'Toplu e-Belge Yazdır', href: 'toplu-ebelge-yazdir.html' },
        { t: 'e-Mükellef Güncelleme', href: 'e-fatura-mukellef.html' },
        { t: 'GİB Mükellef Listesi', href: 'gib-mukellef-listesi.html' },
        { t: 'e-Belge Logları', href: 'e-belge-loglari.html' },
        { t: 'GİB e-Arşiv Fatura Listesi', href: 'gib-earsiv-listesi.html' },
      ] },
      { t: 'e-İrsaliye', items: [
        { t: 'e-Mükellef Güncelleme', href: 'e-irsaliye-mukellef.html' },
        { t: 'e-İrsaliye Gönderim', href: 'e-irsaliye-gonderim.html' },
        { t: 'Gönderim Durum Sorgulama', href: 'e-irsaliye-durum-sorgulama.html' },
        { t: 'e-İrsaliye Alım', href: 'e-irsaliye-alim.html' },
        { t: 'Alınan İrsaliyeler', href: 'alinan-irsaliyeler.html' },
        { t: 'İrsaliye Miktar Değiştirme', href: 'irsaliye-miktar-degistirme.html' },
        { t: 'Gelen Yanıt Listesi', href: 'gelen-yanit-listesi.html' },
        { t: 'e-İrsaliye Düzeltme', href: 'e-irsaliye-duzeltme.html' },
      ] },
      { t: 'e-Müstahsil', items: [
        { t: 'e-Belge Gönderim', href: 'e-mustahsil-gonderim.html' },
        { t: 'e-Belge Durum Sorgulama', href: 'e-mustahsil-durum-sorgulama.html' },
      ] },
      { t: 'Rapor', items: [
        { t: 'Müstahsil Makbuz Listesi', href: 'rapor-mustahsil.html' },
        { t: 'İrsaliye Raporları', items: [
          { t: 'İrsaliye Listesi', href: 'rapor-irsaliye.html' },
          { t: 'İrsaliye Kalemleri Listesi', href: 'rapor-irsaliye-kalem.html' },
          { t: 'Fatura Edilmeyen İrsaliye Listesi', href: 'rapor-faturalanmayan.html' },
        ] },
        { t: 'Fatura Raporları', items: [
          { t: 'Fatura Listesi', href: 'rapor-fatura.html' },
          { t: 'Fatura Kalemler Listesi', href: 'rapor-fatura-kalem.html' },
          { t: 'Vergi Listesi', href: 'rapor-vergi.html' },
          { t: 'Periyodik Fatura Analizi', href: 'rapor-periyodik.html' },
          { t: 'Satış Karlılık Raporu', href: 'rapor-karlilik.html' },
        ] },
      ] },
    ] },
    { t: 'Satınalma Sipariş Yönetimi', ic: 'cart', items: [
      { t: 'Talep Yönetimi', items: [
        { t: 'Satınalma Talepleri', href: 'satinalma-talep.html' },
        { t: 'Talep İzleme', href: 'talep-izleme.html' },
        { t: 'Talep Açma / Kapama', href: 'talep-kapama.html' },
        { t: 'Talep Form Girişi', href: 'talep-form.html' },
        { t: 'Talep Form Planlama', href: 'talep-form-planlama.html' },
        { t: 'Talep Form İzleme', href: 'talep-form-izleme.html' },
        { t: 'Talep Form Kapama', href: 'talep-form-kapama.html' },
      ] },
      { t: 'Teklif Yönetimi', items: [
        { t: 'Satınalma Teklifleri', href: 'alis-teklif.html', also: ['alis-teklif-karti.html'] },
        { t: 'Talepten Teklif Oluşturma', href: 'talepten-teklif.html' },
        { t: 'Teklif Değerlendirme / Sipariş Oluşturma', href: 'teklif-degerlendirme.html' },
        { t: 'Satınalma Teklif Kapama', href: 'alis-teklif-kapama.html' },
        { t: 'Teklif Referans Numaratör Tanım', href: 'teklif-ref-numarator.html' },
        { t: 'Matbuu Teklif Dökümü', href: 'matbuu-teklif.html' },
      ] },
      { t: 'Satınalma Siparişleri', items: [
        { t: 'Satınalma Siparişleri', href: 'alis-siparis.html', also: ['alis-siparis-karti.html'] },
        { t: 'Satınalma Siparişi Kapama', href: 'alis-siparis-kapama.html' },
        { t: 'Matbuu Sipariş Dökümü', href: 'matbuu-siparis.html' },
      ] },
      { t: 'Rapor', items: [
        { t: 'Teklif Listesi', href: 'teklif-listesi.html' },
        { t: 'Teklif Kalemler Listesi', href: 'teklif-kalem.html' },
        { t: 'Sipariş Listesi', href: 'siparis-listesi.html' },
        { t: 'Stok Sipariş Listesi', href: 'stok-siparis.html' },
        { t: 'Sipariş Kalemler Listesi', href: 'siparis-kalem.html' },
        { t: 'Müşteri Sipariş Listesi', href: 'musteri-siparis.html' },
        { t: 'Yapılan Sevkler Listesi', href: 'yapilan-sevkler.html' },
      ] },
      { t: 'Sabit Tanımlar', items: [
        { t: 'Nakliyeci Tanım', href: 'nakliyeci.html' },
        { t: 'Nakliye Şekli Tanım', href: 'nakliye-sekli.html' },
        { t: 'Şoför Tanım', href: 'sofor.html' },
        { t: 'Araç Tanım', href: 'arac.html' },
      ] },
    ] },
    { t: 'Satış Siparişi Yönetimi', ic: 'tag', items: [
      { t: 'Satış Siparişleri', items: [
        { t: 'Satış Siparişleri', href: 'satis-siparis.html', also: ['satis-siparis-karti.html'] },
        { t: 'Satış Siparişi Kapama', href: 'satis-siparis-kapama.html' },
      ] },
      { t: 'Teklif Yönetimi', items: [
        { t: 'Satış Teklifleri', href: 'satis-teklif.html', also: ['satis-teklif-karti.html'] },
        { t: 'Satış Teklif Kapama', href: 'satis-teklif-kapama.html' },
      ] },
    ] },
    { t: 'Finans Yönetimi', ic: 'coins', items: [
      { t: 'Finans İşlemleri', items: [
        { t: 'Finans Fişleri', href: 'finans-fis.html' },
        { t: 'Finans Fiş Eşleme', href: 'fis-esleme.html' },
        { t: 'Çek/Senet Giriş', href: 'cek-giris.html' },
        { t: 'Çek/Senet Çıkış', href: 'cek-cikis.html' },
        { t: 'Çek/Senet Tahsil', href: 'cek-tahsil.html' },
        { t: 'Çek/Senet İade', href: 'cek-iade.html' },
        { t: 'Çek/Senet Karne Giriş', href: 'cek-karne.html' },
        { t: 'Boş Firma Çek/Senet İptali', href: 'cek-iptal.html' },
        { t: 'Çek/Senet Devir Girişi', href: 'cek-devir.html' },
        { t: 'Finans Kayıt İçeri (MT940)', href: 'mt940.html' },
        { t: 'Banka Hesap Hareketleri', href: 'banka-hareketleri.html' },
        { t: 'Matbuu Finans Fiş Dökümü', href: 'matbuu-finans.html' },
      ] },
      { t: 'Kredi İşlemleri', items: [
        { t: 'Kredi Giriş', href: 'kredi-giris.html' },
        { t: 'Kredi Ödeme', href: 'kredi-odeme.html' },
        { t: 'Kredi Kapama', href: 'kredi-kapama.html' },
      ] },
      { t: 'Kur Değerleme', items: [
        { t: 'Finans Kur Değerleme', href: 'finans-degerleme.html' },
        { t: 'Çek/Senet Değerleme', href: 'cek-degerleme.html' },
      ] },
      { t: 'Nakit Akış Yönetimi', items: [
        { t: 'Nakit Akış Raporu', href: 'nakit-akis.html' },
        { t: 'Tahmini Nakit Hareketleri', href: 'tahmini-nakit.html' },
      ] },
      { t: 'Raporlar', items: [
        { t: 'Cari Bakiye', href: 'cari-bakiye.html' },
        { t: 'Cari Ekstre', href: 'cari-ekstre.html' },
        { t: 'Stoklu Cari Ekstre', href: 'cari-ekstre.html?stok' },
        { t: 'Cari Ödeme-Tahsilat Raporu', href: 'cari-vade.html' },
        { t: 'Vade Farkı Listesi', href: 'vade-farki.html' },
        { t: 'Cari Risk Raporu', href: 'cari-risk.html' },
        { t: 'Kasa Bakiye Raporu', href: 'kasa-bakiye.html' },
        { t: 'Kasa Ekstre Raporu', href: 'kasa-ekstre.html' },
        { t: 'Banka Bakiye Listesi', href: 'banka-bakiye.html' },
        { t: 'Banka Ekstre Raporu', href: 'banka-ekstre.html' },
        { t: 'Çek/Senet Raporu', href: 'cek-rapor.html' },
        { t: 'Çek/Senet Hareket Raporu', href: 'cek-hareket.html' },
        { t: 'Kredi Ödeme Listesi', href: 'kredi-listesi.html' },
      ] },
      { t: 'Cari Tanımları', items: [
        { t: 'Cari Kart Tanım', href: 'cari-kart.html', also: ['cari-karti.html'] },
        { t: 'Firma Cari Kart Tanım', href: 'firma-cari.html' },
        { t: 'Cari Kart Toplu İşlemler', href: 'cari-toplu.html' },
        { t: 'Firma Cari Toplu İşlemler', href: 'firma-cari-toplu.html' },
        { t: 'Cari Grup', href: 'cari-grup.html' },
        { t: 'Cari Banka Tanım', href: 'cari-banka.html' },
        { t: 'Satış / Satınalma Temsilci', href: 'temsilci.html' },
        { t: 'Ödeme Planı Tanım', href: 'odeme-plani.html' },
        { t: 'Risk Limit Tanım', href: 'risk-limit.html' },
        { t: 'Risk Grup', href: 'risk-grup.html' },
        { t: 'Adres Türleri', href: 'adres-tur.html' },
        { t: 'Aktivite Girişi', href: 'aktivite.html' },
        { t: 'Aktivite Tür', href: 'aktivite-tur.html' },
      ] },
      { t: 'Kasa ve Banka Tanımları', items: [
        { t: 'Kasa Tanım', href: 'kasa-tanim.html' },
        { t: 'Firma Bazında Kasa Tanım', href: 'firma-kasa.html' },
        { t: 'Banka Hesap', href: 'banka-hesap.html' },
        { t: 'İşyeri Bazında Banka Hesap', href: 'isyeri-banka.html' },
        { t: 'Banka Kartı Toplu İşlemler', href: 'banka-toplu.html' },
        { t: 'Banka Hesap Tip', href: 'hesap-tip.html' },
        { t: 'Banka Parametre', href: 'banka-parametre.html' },
        { t: 'Banka Firma Para Eşle', href: 'banka-para.html' },
        { t: 'Banka Hesap-Şablon Tanım', href: 'banka-sablon.html' },
        { t: 'BankaBakiyem Tanım', href: 'banka-bakiyem.html' },
      ] },
      { t: 'Çek/Senet Tanımları', items: [
        { t: 'Keşideci Tanım', href: 'kesideci.html' },
        { t: 'Çek/Senet Pozisyon', href: 'poz.html' },
        { t: 'Çek/Senet Pozisyon Grup Tanım', href: 'poz-grup.html' },
        { t: 'Firma Çek/Senet Pozisyon', href: 'firma-poz.html' },
        { t: 'Portföy Numaratör Tanım', href: 'portfoy-no.html' },
      ] },
      { t: 'Nakit ve Kur Tanımları', items: [
        { t: 'Nakit Hareket Kod Tanım', href: 'nakit-kod.html' },
        { t: 'Nakit Hareket Grup Tanım', href: 'nakit-grup.html' },
        { t: 'Firma Nakit Hareket Kod Tanım', href: 'firma-nakit.html' },
        { t: 'Nakit Akış Şablonu', href: 'nakit-sablon.html' },
        { t: 'Kur Değerleme Dönem Tanım', href: 'kur-donem.html' },
      ] },
    ] },
    { t: 'Muhasebe Yönetimi', ic: 'book', items: [
      { t: 'Fiş İşlemleri', items: [
        { t: 'Muhasebe Fişleri', href: 'muhasebe-fis.html' },
        { t: 'Matbuu Muhasebe Fiş Dökümü', href: 'matbuu-muhasebe.html' },
        { t: 'Muhasebe Fiş Kilitleme', href: 'muh-kilit.html' },
        { t: 'Fatura Entegrasyon Düzeltme', href: 'fatura-duzeltme.html' },
        { t: 'Muhasebe Kur Değerleme', href: 'finans-degerleme.html?m' },
        { t: 'Kapanış / Açılış Fişleri', href: 'donem-sonu.html' },
        { t: 'Müşavire Fişleri Gönder', href: 'musavir.html' },
        { t: 'Yansıtma İşlemleri', href: 'yansitma.html' },
      ] },
      { t: 'Resmi Defterler', items: [
        { t: 'Yevmiye Defteri', href: 'yevmiye-defteri.html' },
        { t: 'Defter-i Kebir', href: 'defter-kebir.html' },
        { t: 'Yevmiye Madde Numaraları', href: 'madde-no.html' },
        { t: 'e-Defter', href: 'e-defter.html' },
        { t: 'e-Defter Bilgi Güncelleme', href: 'e-defter-bilgi.html' },
        { t: 'e-Envanter', href: 'e-envanter.html' },
      ] },
      { t: 'Mizan ve Raporlar', items: [
        { t: 'Mizan', href: 'mizan.html' },
        { t: 'Muavin Defter', href: 'muavin.html' },
        { t: 'İndirilecek KDV Listesi', href: 'indirilecek-kdv.html' },
        { t: 'Gelir Gider Analizi', href: 'istatistik-analiz.html' },
      ] },
      { t: 'Mali Tablolar', items: [
        { t: 'Gelir Tablosu', href: 'gelir-tablosu.html' },
        { t: 'Bilanço', href: 'bilanco.html' },
      ] },
      { t: 'e-Beyanname', items: [
        { t: 'KDV1 Beyanname Dökümü', href: 'beyan-kdv1.html' },
        { t: 'KDV2 Beyanname Dökümü', href: 'beyan-kdv2.html' },
        { t: 'Form Ba-Bs', href: 'beyan-babs.html' },
        { t: 'Muhtasar Beyanname Dökümü', href: 'beyan-muhtasar.html' },
        { t: 'Geçici Vergi Beyanname Dökümü', href: 'beyan-gecici.html' },
        { t: 'Kurumlar Vergisi Beyanname Dökümü', href: 'beyan-kurumlar.html' },
        { t: 'Turizm Payı Beyanname Dökümü', href: 'beyan-turizm.html' },
      ] },
      { t: 'Enflasyon Muhasebesi', items: [
        { t: 'Özsermaye Düzeltmesi', href: 'enf-ozsermaye.html' },
        { t: 'Stok Düzeltmesi', href: 'enf-stok.html' },
        { t: 'Yİ-ÜFE Katsayıları', href: 'ufe-katsayi.html' },
        { t: 'Parasal Olmayan Hesaplar', href: 'enf-hesap.html' },
        { t: 'Stok Düzeltme Parametresi', href: 'enf-stok-param.html' },
      ] },
      { t: 'Hesap Planı', items: [
        { t: 'Hesap Planı', href: 'hesap-plani.html' },
        { t: 'Firma Hesap Planı', href: 'firma-hesap-plani.html' },
        { t: 'Hesap Planı Toplu İşlemler', href: 'hesap-plani-toplu.html' },
        { t: 'Hesap Planı Tipleri', href: 'hesap-plan-tip.html' },
        { t: 'Kâr Merkezleri', href: 'kar-merkezi.html' },
        { t: 'Firma/İşyeri Bazında Kâr Merkezi', href: 'firma-kar-merkezi.html' },
        { t: 'Kâr Merkezi Grup Tanım', href: 'kar-merkezi-grup.html' },
        { t: 'Gelir Gider Tipleri', href: 'gg-tip.html' },
        { t: 'Gelir Gider Grupları', href: 'gg-grup.html' },
      ] },
      { t: 'Muhasebe Tanımları', items: [
        { t: 'Yansıtma Şablon Tanım', href: 'yansitma-sablon.html' },
        { t: 'Dönem Tanım', href: 'mali-donem.html' },
        { t: 'Beyanname Tip Kod Tanım', href: 'beyan-tip.html' },
        { t: 'Beyanname Şablon Tanım', href: 'beyan-sablon.html' },
        { t: 'Beyanname Sorumlu Tanım', href: 'beyan-sorumlu.html' },
        { t: 'Firma / İşyeri e-Mükellef Tanım', href: 'e-mukellef-tanim.html' },
        { t: 'e-Defter Parametre Tanım', href: 'e-defter-param.html' },
        { t: 'e-Envanter Parametre Tanım', href: 'e-envanter-param.html' },
      ] },
    ] },
    { t: 'Dış Ticaret Yönetimi', ic: 'truck', items: [
      { t: 'Teslim Şekli', href: 'teslim-sekli.html' },
      { t: 'Ödeme Şekli', href: 'odeme-sekli.html' },
    ] },
    { t: 'Sabit Kıymet Yönetimi', ic: 'calc', items: [
      { t: 'Sabit Kıymet Kartları', href: 'sabit-kiymet.html' },
      { t: 'Sabit Kıymet Enflasyon Düzeltmesi', href: 'enf-sabit.html' },
    ] },
    { t: 'Genel Sistem Tanımları', ic: 'settings', items: [
      { t: 'Genel Ayarlar', items: [
        { t: 'Modül Parametreleri', href: 'modul-parametre.html' },
        { t: 'Son İşlem Tarihleri', href: 'son-islem.html' },
        { t: 'Maliyet Kilit Tarihi', href: 'stok-maliyetlendirme.html?kilit' },
        { t: 'Belge Numara Tanım', href: 'belge-numara.html' },
        { t: 'Hareket Kodları', href: 'hareket-kod.html' },
        { t: 'Fiş Tipi Tanım', href: 'fis-tip.html' },
        { t: 'İşlem Tipi Tanım', href: 'islem-tip.html' },
        { t: 'İskonto Tanım', href: 'iskonto.html' },
        { t: 'Vade / İskonto Tanım', href: 'vade-iskonto.html' },
        { t: 'Ödeme Planı Tanım', href: 'odeme-plani.html?s' },
      ] },
      { t: 'Firma ve Lokasyon', items: [
        { t: 'Firma Tanım', href: 'firma.html' },
        { t: 'İşyeri Tanım', href: 'isyeri.html' },
        { t: 'Ülke Tanım', href: 'ulke.html' },
        { t: 'İl Tanım', href: 'il.html' },
        { t: 'İlçe Tanım', href: 'ilce.html' },
      ] },
      { t: 'Döviz ve Banka', items: [
        { t: 'Günlük Kurlar', href: 'gunluk-kur.html' },
        { t: 'Kur Tipleri', href: 'kur-tip.html' },
        { t: 'Para Birimi', href: 'para-birimi.html' },
        { t: 'Bankalar', href: 'bankalar.html' },
        { t: 'Şubeler', href: 'subeler.html' },
      ] },
      { t: 'Vergiler', items: [
        { t: 'Vergi Tanım', href: 'vergi-tanim.html' },
        { t: 'Vergi Tip', href: 'vergi-tip.html' },
        { t: 'Vergi / Kesinti Şeması', href: 'vergi-sema.html' },
        { t: 'Vergi Daire', href: 'vergi-dairesi.html' },
      ] },
      { t: 'Muhasebe Entegrasyon', items: [
        { t: 'Muhasebe Entegrasyon Tanım', href: 'ent-muhasebe.html' },
        { t: 'Entegrasyon Kodları', href: 'ent-kod.html' },
        { t: 'Vergi Entegrasyon Tanım', href: 'ent-vergi.html' },
        { t: 'İskonto Entegrasyon Tanım', href: 'ent-iskonto.html' },
        { t: 'Stok / Hizmet Entegrasyon', href: 'ent-stok.html' },
        { t: 'Kartlara Ait Entegrasyon', href: 'ent-kart.html' },
      ] },
      { t: 'e-Belge Tanımları', items: [
        { t: 'e-Belge Kullanıcı Tanım', href: 'e-belge-kullanici.html' },
        { t: 'e-Belge Numara Tanım', href: 'e-belge-numara.html' },
        { t: 'e-Belge Dizayn', href: 'e-belge-dizayn.html' },
        { t: 'e-Belge Şablon Tanım', href: 'e-belge-sablon.html' },
        { t: 'Stok Birleştirme', href: 'stok-birlestirme.html' },
      ] },
      { t: 'Takvim', items: [
        { t: 'Çalışma Takvimi', href: 'takvim.html' },
        { t: 'Tatil Tanım', href: 'tatil.html' },
        { t: 'Takvim Tip Tanım', href: 'takvim-tip.html' },
        { t: 'Takvim Mola Tanım', href: 'mola.html' },
      ] },
      { t: 'Kullanıcı ve Yetki', items: [
        { t: 'Kullanıcı Tanım', href: 'kullanici.html' },
        { t: 'Yetki Profilleri', href: 'profil.html' },
        { t: 'İşyeri Profil Tanım', href: 'isyeri-profil.html' },
        { t: 'Alan Bazlı Yetki', href: 'alan-yetki.html' },
        { t: 'Veri Yetki', href: 'veri-yetki.html' },
        { t: 'Zorunlu Alan Tanım', href: 'zorunlu-alan.html' },
        { t: 'Ekran Kontrolü', href: 'ekran-kontrol.html' },
        { t: 'Kullanıcı İzleme', href: 'kullanici-izleme.html' },
        { t: 'Kullanıcı API Yetkisi', href: 'api-yetki.html' },
        { t: 'SMS Tanım', href: 'sms-tanim.html' },
        { t: 'Arka Plan İşlemleri', href: 'arka-plan.html' },
      ] },
      { t: 'Kişisel İşlemler', items: [
        { t: 'Kullanıcı Menü Tanım', href: 'menu-tanim.html' },
        { t: 'Şifre Değiştirme', href: 'sifre-degistir.html' },
      ] },
      { t: 'Aktarma ve Uyarı', items: [
        { t: 'CSV Transfer', href: 'csv-transfer.html' },
        { t: 'CSV Alan Güncelleme', href: 'csv-transfer.html?guncelle' },
        { t: 'Toplu Resim Aktarma', href: 'resim-transfer.html' },
        { t: 'Uyarı Tanım', href: 'uyari-tanim.html' },
      ] },
      { t: 'Rapor ve Portal', items: [
        { t: 'Rapor Tanım', href: 'rapor-tanim.html' },
        { t: 'Rapor Dizayn Tanıtma', href: 'rapor-dizayn.html' },
        { t: 'Ekran - Rapor Tanım', href: 'ekran-rapor.html' },
        { t: 'Portlet Tanım', href: 'portlet.html' },
        { t: 'Portlet Kategori', href: 'portlet-kategori.html' },
      ] },
      { t: 'Diğer Tanımlar', items: [
        { t: 'Özel Kod Tanım', href: 'ozel-kod.html' },
        { t: 'Kategori Tanım', href: 'kategori.html' },
        { t: 'Kategori Etiket Tanım', href: 'kategori-etiket.html' },
        { t: 'Ek Alan Etiket Tanım', href: 'ek-alan.html' },
        { t: 'Genel Açıklama Etiket Tanım', href: 'genel-aciklama.html' },
        { t: 'Belge Açıklama Şablonları', href: 'aciklama-sablon.html' },
        { t: 'İşlem Sebep Tanım', href: 'islem-sebep.html' },
        { t: 'İstisna Kod Tanım', href: 'istisna-kod.html' },
        { t: 'Gümrük Kapısı Tanım', href: 'gumruk-kapisi.html' },
        { t: 'Kontak Tanım', href: 'kontak.html' },
        { t: 'Kontak Grupları Tanım', href: 'kontak-grup.html' },
        { t: 'Sicil Tanım', href: 'sicil.html' },
        { t: 'Unvan Tanım', href: 'unvan.html' },
        { t: 'Meslek Tanım', href: 'meslek.html' },
        { t: 'Kimlik Türleri', href: 'kimlik-tur.html' },
        { t: 'Ticaret Sicil Müdürlüğü', href: 'ticaret-sicil.html' },
        { t: 'NACE Faaliyet Kod Tanım', href: 'nace.html' },
        { t: 'Dil Tanım', href: 'dil.html' },
        { t: 'Dil Etiket Tanım', href: 'dil-etiket.html' },
        { t: 'Ek Yardım Tanım', href: 'ek-yardim.html' },
      ] },
    ] },
    { t: 'Dinamik Listeler', ic: 'folder', items: [
      { t: 'Dinamik Liste', href: 'dinamik-liste.html' },
      { t: 'Finans Fiş Listesi', href: 'dinamik-liste.html?k=finans' },
      { t: 'Banka Bakiye Listesi', href: 'dinamik-liste.html?k=banka' },
      { t: 'Kasa Bakiye Listesi', href: 'dinamik-liste.html?k=kasa' },
      { t: 'Cari Bakiye Listesi', href: 'dinamik-liste.html?k=cari' },
      { t: 'Mali Envanter Listesi', href: 'dinamik-liste.html?k=envanter' },
      { t: 'Fatura Kalemleri Listesi', href: 'dinamik-liste.html?k=fatura' },
      { t: 'İrsaliye Kalemleri Listesi', href: 'dinamik-liste.html?k=irsaliye' },
      { t: 'Sipariş Kalemleri Listesi', href: 'dinamik-liste.html?k=siparis' },
      { t: 'Muhasebe Fiş Listesi', href: 'dinamik-liste.html?k=muhasebe' },
    ] },
  ];
  // Bütün ekranların düz listesi (Kullanıcı Menü Tanım) ve sık kullanılanlar
  const duzle = (l, yol) => l.flatMap((g) => (g.items ? duzle(g.items, [...yol, g.t]) : g.href ? [{ t: g.t, href: g.href, yol: yol.join(' › ') }] : []));
  window.MENULISTE = [...new Map(duzle(MENU, []).map((r) => [r.href, r])).values()];
  try { const f = JSON.parse(localStorage.getItem('girus.favori.v1') || '[]').map((h) => window.MENULISTE.find((r) => r.href === h)).filter(Boolean); if (f.length) MENU.unshift({ t: 'Sık kullanılanlar', ic: 'tag', fav: true, items: f.map((r) => ({ t: r.t, href: r.href, fav: true })) }); } catch (e) { /* yoksay */ }
  const KEY_OPEN = 'girus.navOpen';
  const KEY_GROUPS = 'girus.navGroups';
  const app = document.getElementById('app');
  const nav = document.querySelector('.sidebar');
  const menu = document.getElementById('sideMenu');
  const toggle = document.getElementById('sidebarToggle');
  if (!app || !nav || !menu) return;

  /* ---------- Yetki profili ----------
     Seviyeler sistem-data.js'te hesaplanır ve burada saklı kopyadan uygulanır: menü ilk çizimde doğru gelir.
     Yok: menüde görünmez, sayfa açılmaz · Görüntüle: kayıt düğmeleri gizlenir, kayıt yazılmaz · Düzenle: silme yok */
  const KEY_YETKI = 'girus.yetkiM.v1', oku0 = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const USTM = { 'Hızlı Bilgi İzleme': 'Raporlar', 'Stok Yönetimi': 'Stok', 'İrsaliye-Fatura Yönetimi': 'İrsaliye / Fatura', 'Satınalma Sipariş Yönetimi': 'Satınalma', 'Satış Siparişi Yönetimi': 'Satış', 'Finans Yönetimi': 'Finans', 'Muhasebe Yönetimi': 'Muhasebe', 'Dış Ticaret Yönetimi': 'Satış', 'Sabit Kıymet Yönetimi': 'Muhasebe', 'Genel Sistem Tanımları': 'Sistem' };
  let yetki = oku0(KEY_YETKI, {});
  const SIRA = ['Yok', 'Görüntüle', 'Düzenle', 'Tam yetki'], seviye = (m) => SIRA[Math.min(3, ...String(m || '').split('+').filter(Boolean).map((x) => SIRA.indexOf(yetki[x] || 'Tam yetki')))], kisit = (m) => String(m).split('+').find((x) => (yetki[x] || 'Tam yetki') === seviye(m)) || m;
  // Hızlı Bilgi İzleme ekranları gösterdikleri verinin modülüne de bağlıdır
  const IZLEME = { 'kasa-izleme.html': 'Finans', 'banka-izleme.html': 'Finans', 'cek-senet-izleme.html': 'Finans', 'ortalama-vade.html': 'Finans', 'muhasebe-izleme.html': 'Muhasebe', 'kar-merkezi-izleme.html': 'Muhasebe', 'stok-izleme.html': 'Stok', 'seri-izleme.html': 'Stok', 'fatura-fiyat-izleme.html': 'İrsaliye / Fatura' }, yaprakM = (it, m) => (m === 'Raporlar' && IZLEME[it.href] ? `${IZLEME[it.href]}+Raporlar` : m);
  const raporM = (it, m) => (/^Rapor/.test(it.t) && it.items && m !== 'Sistem' && !/Raporlar/.test(m) ? `${m}+Raporlar` : m);
  const modulBul = (it, m, s = sayfa0) => ((it.href && !it.fav && (it.href === s || (it.also || []).includes(s))) ? yaprakM(it, m) : (it.items || []).reduce((o, x) => o || modulBul(x, raporM(it, m), s), ''));
  const sayfa0 = location.pathname.split('/').pop() || 'index.html', sayfaModul = (s) => MENU.reduce((o, g) => o || modulBul(g, USTM[g.t] || '', s), ''), MODULUM = sayfaModul(sayfa0);
  const suzM = (l, m) => l.map((it) => { const mm = raporM(it, m); if (it.items) { const k = suzM(it.items, mm); return k.length ? { ...it, items: k } : null; } return seviye(yaprakM(it, mm)) === 'Yok' ? null : it; }).filter(Boolean);
  const menuGor = () => MENU.map((g) => (USTM[g.t] && g.items ? (([x]) => x || null)(suzM([g], USTM[g.t])) : g)).filter(Boolean);
  // Kayıt değiştiren düğmeler
  const YAZ = /^(yeni|düzelt|düzenle|kaydet|sil|kopyala|pasife|aktifleştir|gönder|reddet|red|kabul|iptal|ciro|teminata|doldur|bankaya|tahsil|öde|ödendi|ödeme|tahsilat|virman|mahsup|onayla|kilitle|planla|tamamla|dönüştür|maliyetlendir|gerçekleştir|değiştir|karşılıksız|revize|üret|eşle)(\s|$)|\s(oluştur|sil|kaydet|gönder|ekle|ver|ata|gir|eşle|onayla|düzelt|değiştir|güncelle|kaldır|kapat|yansıt|kopyala|işle|al|yap|aç|çevir|iste|karşıla|kur|tanıt|et)$|kaydet|mahsup fişi$/;
  const GUVENLI = /^(kapat|tümünü aç|ana hesaplara kapat|listeyi kopyala|filtre|sütun|aramayı|fişi aç|siparişi aç|seri bilgilerini aç|takip et|devam et|sık kullan|listeden çıkar|gösterge|şifre|seçimi kaldır|kaydetmeden|menüyü|detayı|takvimi|seçilenleri yazdır)/, SILME = /^(sil|(seçilenleri|kayıtları|kaydı|fişi|numaraları|seçili serileri|tüm serileri) sil)$/;
  const yaziOf = (b) => ((b.innerText || '').trim() || b.getAttribute('aria-label') || '').toLocaleLowerCase('tr-TR').replace(/[\d().…]+/g, '').replace(/\s+/g, ' ').trim();
  const yasak = (b) => { if (b.matches('[role="tab"],[role="option"],th *,[data-hazir],[data-yetki-serbest]') || b.closest('.sidebar, .topbar, .yetki-serit')) return false; const y = yaziOf(b), s = seviye(MODULUM); return !!y && !GUVENLI.test(y) && (s === 'Görüntüle' ? YAZ.test(y) : s === 'Düzenle' && SILME.test(y)); };
  const isaretle = () => document.querySelectorAll('.page button, .page a.btn, .drawer button, .menu button, [role="dialog"] button').forEach((b) => { const y = yasak(b); if (y !== b.hasAttribute('data-yetkisiz')) b.toggleAttribute('data-yetkisiz', y); });
  const YENI_FORM = /^(index|irsaliye-giris)\.html$|-karti\.html$/;
  let bekci = null, sonTik = 0;
  function yetkiUygula() {
    const s = seviye(MODULUM), q = new URLSearchParams(location.search), kok = document.documentElement, yeniF = s === 'Görüntüle' && (['yeni', 'kopya', 'irsaliye', 'siparis'].some((k) => q.has(k)) || (YENI_FORM.test(sayfa0) && !q.get('id')));
    if (s === 'Görüntüle' && YENI_FORM.test(sayfa0) && q.get('id') && !q.has('kopya') && q.get('mod') !== 'incele') { q.set('mod', 'incele'); location.replace(`${sayfa0}?${q}`); return; }
    const kapali = s === 'Yok' || yeniF; kok.classList.toggle('yetki-yok', kapali); const eski = document.querySelector('.yetki-kart'); if (eski) eski.remove(); const alan = document.getElementById('page') || document.querySelector('.page');
    if (kapali && alan) alan.insertAdjacentHTML('afterend', `<section class="yetki-kart card" role="alert"><h1>${s === 'Yok' ? 'Bu ekranı açma yetkiniz yok' : 'Yeni kayıt açma yetkiniz yok'}</h1><p>${esc(yetki._ad || '')} profilinde ${esc(kisit(MODULUM))} modülü ${s === 'Yok' ? 'kapalı' : 'yalnız görüntülenebilir'}. Yetki Profilleri ekranından değiştirilebilir.</p><a class="btn btn--primary" href="genel-bakis.html">Genel Bakış’a dön</a></section>`);
    if (!bekci && (s === 'Görüntüle' || s === 'Düzenle')) { let p = 0; bekci = new MutationObserver(() => { if (!p) p = requestAnimationFrame(() => { p = 0; isaretle(); }); }); bekci.observe(document.body, { childList: true, subtree: true, characterData: true }); } if (bekci) isaretle();
    const sr = document.querySelector('.yetki-serit'); if (sr) sr.remove();
    if (yetki._dene) { document.body.insertAdjacentHTML('beforeend', `<div class="yetki-serit" role="status"><span><b>${esc(yetki._ad)}</b> profiliyle bakıyorsunuz</span><button type="button" class="btn btn--sm">Kendi profilime dön</button></div>`); document.querySelector('.yetki-serit button').addEventListener('click', () => { localStorage.removeItem('girus.profilDene'); localStorage.removeItem(KEY_YETKI); location.reload(); }); }
  }
  const uyar = () => toast(`Bu modülde yalnız görüntüleme yetkiniz var (${yetki._ad || 'profil'})`);
  document.addEventListener('click', (e) => { sonTik = Date.now(); const b = e.target.closest && e.target.closest('button, a.btn'); if (b && seviye(MODULUM) !== 'Tam yetki' && yasak(b)) { e.preventDefault(); e.stopImmediatePropagation(); uyar(); } }, true);
  // Son güvence: yalnız görüntüleme yetkisinde kayıt verisi yazılmaz; ekran tercihleri yazılabilir
  const TERCIH = /^girus\.(nav|sekme|sira|kolon|lineCols|planAcik|genelBakis|favori|etiketAyar|yetkiM|profilDene|raporSablon|matbuHiza|kullaniciSorgu)/, yazE = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) { if (this === localStorage && seviye(MODULUM) === 'Görüntüle' && /^girus\./.test(k) && !TERCIH.test(k)) { if (Date.now() - sonTik < 1500) setTimeout(uyar, 80); return; } yazE.call(this, k, v); };
  window.YETKI = { uygula(y) { const a = JSON.stringify(y), f = a !== JSON.stringify(yetki); if (f) { yetki = y; try { yazE.call(localStorage, KEY_YETKI, a); } catch (e) { /* yoksay */ } render(); yetkiUygula(); } }, seviye, modul: MODULUM, sayfa: (u) => seviye(sayfaModul(String(u).split(/[?#]/)[0])) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', yetkiUygula); else setTimeout(yetkiUygula, 0);

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = (s) => String(s).toLocaleLowerCase('tr-TR');
  const page = location.pathname.split('/').pop() || 'index.html';
  const isCur = (it) => it.href && !it.fav && (it.href === page || (it.also || []).includes(page));
  const hasCur = (g) => (g.items || []).some((it) => isCur(it) || hasCur(it));
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const narrow = () => matchMedia('(max-width: 900px)').matches;

  let groups = new Set(read(KEY_GROUPS, []));
  // Açık sayfanın bulunduğu yol açık gelir; diğer menüler kapalı (akordeon)
  const yol = new Set();
  const acik = (g) => { if (g.items && hasCur(g)) { yol.add(g.t); g.items.forEach(acik); } };
  MENU.forEach(acik);
  if (yol.size) groups = yol;
  // Akordeon: bir menü açılınca aynı seviyedeki diğer menüler (ve altları) kapanır
  const altAdlar = (it, out = []) => { (it.items || []).forEach((x) => { if (x.items) { out.push(x.t); altAdlar(x, out); } }); return out; };
  const kardesListe = (list, name) => {
    if (list.some((x) => x.items && x.t === name)) return list;
    for (const x of list) { if (x.items) { const r = kardesListe(x.items, name); if (r) return r; } }
    return null;
  };
  function tekAc(name, btn) {
    const ust = btn.classList.contains('side-top');
    let liste = MENU;
    if (!ust) {
      const mod = MENU.find((m) => m.t === btn.closest('.side-group')?.querySelector(':scope > .side-top')?.dataset.group);
      liste = (mod && kardesListe(mod.items || [], name)) || [];
    }
    const hedef = liste.find((x) => x.items && x.t === name);
    const koru = new Set(hedef ? [hedef.t, ...altAdlar(hedef)] : [name]);
    liste.forEach((x) => { if (x.items && x !== hedef) [x.t, ...altAdlar(x)].forEach((n) => { if (!koru.has(n)) groups.delete(n); }); });
    groups.add(name);
  }
  let query = '';

  function leaf(it, depth) {
    const cur = isCur(it);
    const label = query ? mark(it.t) : esc(it.t);
    if (it.items) {
      // Alt modül (e-Fatura vb.): kendi içinde açılıp kapanır
      const open = query ? true : groups.has(it.t);
      const kids = query && !matches(it) ? it.items.filter(uyan) : it.items;
      return `<li class="side-subgrp${hasCur(it) ? ' has-active' : ''}"><button type="button" class="side-item side-item--sub${open ? ' is-open' : ''}" style="--d:${depth}" data-group="${esc(it.t)}" aria-expanded="${open}"><span>${label}</span><svg class="ic ic--xs"><use href="#i-chevron-down"/></svg></button>${open ? `<ul class="side-nest">${dal(kids, depth + 1)}</ul>` : ''}</li>`;
    }
    return `<li><a href="${it.href || '#'}" class="side-item${cur ? ' is-active' : ''}${it.href ? '' : ' is-soon'}" style="--d:${depth}"${cur ? ' aria-current="page"' : ''}${it.href ? '' : ` data-soon="${esc(it.t)}"`}><span>${label}</span></a></li>`;
  }
  // Ardışık sayfa bağlantıları tek bir kartın içinde, alt gruplar ayrı kart satırı olarak
  function dal(items, depth) {
    let out = '', run = '';
    const kapat = () => { if (run) { out += `<li class="side-list"><ul>${run}</ul></li>`; run = ''; } };
    items.forEach((it) => { if (it.items) { kapat(); out += leaf(it, depth); } else run += leaf(it, depth); });
    kapat();
    return out;
  }
  function mark(t) {
    const i = norm(t).indexOf(norm(query));
    if (i < 0) return esc(t);
    return esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + query.length)) + '</mark>' + esc(t.slice(i + query.length));
  }
  const matches = (it) => norm(it.t).includes(norm(query));
  const uyan = (it) => matches(it) || (it.items || []).some(uyan);

  function render() {
    const html = menuGor().map(ciz1).join('');
    menu.innerHTML = html || '<li class="side-empty side-empty--search">Eşleşen menü yok</li>';
  }
  function ciz1(g) {
    return [g].map((g) => {
      const active = hasCur(g);
      const title = esc(g.t);
      if (!g.items) {
        if (query && !matches(g)) return '';
        if (g.href) { const cur = isCur(g); return `<li class="side-group side-group--tek${cur ? ' has-active' : ''}"><a href="${g.href}" class="side-top" title="${title}"${cur ? ' aria-current="page"' : ''}><svg class="ic"><use href="#i-${g.ic}"/></svg><span>${query ? mark(g.t) : title}</span></a></li>`; }
        return `<li><a href="#" class="side-top" title="${title}" data-soon="${title}"><svg class="ic"><use href="#i-${g.ic}"/></svg><span>${query ? mark(g.t) : title}</span></a></li>`;
      }
      let kids = g.items;
      if (query) {
        kids = matches(g) ? g.items : g.items.filter(uyan);
        if (!kids.length && !matches(g)) return '';
      }
      const open = query ? true : groups.has(g.t);
      const body = kids.length
        ? dal(kids, 1)
        : '<li class="side-empty">Bu modülün ekranları henüz eklenmedi</li>';
      return `<li class="side-group${open ? ' is-open' : ''}${active ? ' has-active' : ''}">
        <button type="button" class="side-top" title="${title}" aria-expanded="${open}" data-group="${title}">
          <svg class="ic"><use href="#i-${g.ic}"/></svg><span>${query ? mark(g.t) : title}</span>
          <svg class="ic ic--xs side-caret" aria-hidden="true"><use href="#i-chevron-down"/></svg>
        </button>
        <ul class="side-sub">${body}</ul>
      </li>`;
    }).join('');
  }

  function setOpen(open, remember = true) {
    app.classList.toggle('is-nav-open', open);
    if (toggle) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Menüyü daralt' : 'Menüyü genişlet');
    }
    if (remember && !narrow()) localStorage.setItem(KEY_OPEN, JSON.stringify(open));
    window.dispatchEvent(new Event('resize'));
  }

  function toast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast is-visible';
    clearTimeout(toast.t);
    toast.t = setTimeout(() => el.classList.remove('is-visible'), 2600);
  }

  /* Arama kutusu: logonun altına */
  const search = document.createElement('label');
  search.className = 'side-search';
  search.innerHTML = '<svg class="ic ic--sm"><use href="#i-search"/></svg><input type="search" placeholder="Hızlı arama..." aria-label="Menüde ara">';
  nav.insertBefore(search, menu);
  const logo = nav.querySelector('.sidebar__logo');
  if (logo && toggle) {
    const head = document.createElement('div');
    head.className = 'sidebar__head';
    nav.insertBefore(head, logo); head.append(logo, toggle);
    const u = toggle.querySelector('use');
    if (u && document.getElementById('i-chevron-left')) u.setAttribute('href', '#i-chevron-left');
  }
  /* Alt: kullanıcı kartı + sürüm */
  const alt = document.createElement('div');
  alt.className = 'side-foot';
  alt.innerHTML = `<div class="side-user-wrap">
      <div class="side-user-menu" id="sideUserMenu" role="menu" hidden>
        <button type="button" role="menuitem" data-soon="Profilim">Profilim</button>
        <button type="button" role="menuitem" data-soon="Firma / dönem değiştir">Firma / dönem değiştir</button>
        <button type="button" role="menuitem" data-soon="Şifre değiştir">Şifre değiştir</button>
        <hr>
        <button type="button" role="menuitem" class="is-danger" data-soon="Çıkış yap">Çıkış yap</button>
      </div>
      <button type="button" class="side-user" aria-haspopup="menu" aria-expanded="false" aria-controls="sideUserMenu" title="Çiğdem Ürgen">
        <span class="side-user__av" aria-hidden="true">ÇU</span>
        <span class="side-user__txt"><b>Çiğdem Ürgen</b><small>cigdem.urgen</small></span>
        <svg class="side-user__ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 9 5-5 5 5M7 15l5 5 5-5"/></svg>
      </button>
    </div>
    <div class="side-ver">V3.1.16373 ORACLE ORATEST</div>`;
  nav.appendChild(alt);
  const uBtn = alt.querySelector('.side-user'), uMenu = alt.querySelector('.side-user-menu');
  const uKapat = () => { uMenu.hidden = true; uBtn.setAttribute('aria-expanded', 'false'); };
  uBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!app.classList.contains('is-nav-open')) { setOpen(true); return; }
    const ac = uMenu.hidden; uMenu.hidden = !ac; uBtn.setAttribute('aria-expanded', String(ac));
  });
  uMenu.addEventListener('click', (e) => { const b = e.target.closest('[data-soon]'); if (b) { uKapat(); toast(`${b.dataset.soon} · prototipte henüz yok`); } });
  document.addEventListener('click', (e) => { if (!alt.contains(e.target)) uKapat(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !uMenu.hidden) { uKapat(); uBtn.focus(); } });
  const input = search.querySelector('input');
  input.addEventListener('input', () => { query = input.value.trim(); render(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { input.value = ''; query = ''; render(); }
    if (e.key === 'Enter') { const first = menu.querySelector('a.side-item:not(.is-soon), a.side-item'); if (first) first.click(); }
  });
  // Daraltılmışken arama ikonuna basınca menüyü açıp kutuya odaklan
  search.addEventListener('mousedown', (e) => {
    if (!app.classList.contains('is-nav-open')) { e.preventDefault(); setOpen(true); setTimeout(() => input.focus(), 0); }
  });

  menu.addEventListener('click', (e) => {
    const g = e.target.closest('[data-group]');
    if (g) {
      const name = g.dataset.group;
      if (!app.classList.contains('is-nav-open')) { tekAc(name, g); setOpen(true); }
      else if (!query) groups.has(name) ? groups.delete(name) : tekAc(name, g);
      localStorage.setItem(KEY_GROUPS, JSON.stringify([...groups]));
      const ust = g.classList.contains('side-top');
      render();
      // Üstteki menü kapanınca açılan başlık kaymasın: görünür alana getir
      if (groups.has(name)) { const yeni = [...menu.querySelectorAll(ust ? '.side-top[data-group]' : '.side-item--sub[data-group]')].find((b) => b.dataset.group === name); if (yeni) yeni.scrollIntoView({ block: 'nearest' }); }
      return;
    }
    const soon = e.target.closest('[data-soon]');
    if (soon) { e.preventDefault(); toast(`${soon.dataset.soon} · bu ekran prototipte henüz yok`); }
  });

  // Daralt/genişlet: sayfa betiklerindeki dinleyici sınıfı değiştirir, burada yalnız hatırlanır
  if (toggle) toggle.addEventListener('click', () => {
    setTimeout(() => {
      const open = app.classList.contains('is-nav-open');
      if (!narrow()) localStorage.setItem(KEY_OPEN, JSON.stringify(open));
      window.dispatchEvent(new Event('resize'));
    }, 0);
  });
  // Dar ekranda açık menü içeriğin üstünde: dışarı tıklayınca kapanır
  document.addEventListener('click', (e) => {
    if (narrow() && app.classList.contains('is-nav-open') && !nav.contains(e.target)) setOpen(false, false);
  });

  // Form sayfalarında başlık + düğmeler kaydırırken sabit kalır; sekmeler onun altına oturur
  const baslikSabitle = () => {
  const heads = [...document.querySelectorAll('.page > .page-head:has(+ .tabs), #viewForm > .page-head')];
  if (heads.length) {
    const root = document.documentElement;
    const olc = () => { const h = heads.find((x) => x.offsetParent); root.style.setProperty('--head-h', (h && getComputedStyle(h).position === 'sticky' ? h.offsetHeight : 0) + 'px'); };
    const ro = new ResizeObserver(olc);
    heads.forEach((h) => { h.classList.add('is-sticky'); ro.observe(h); });
    const kay = () => { const on = window.scrollY > 8; heads.forEach((h) => h.classList.toggle('is-stuck', on)); };
    window.addEventListener('scroll', kay, { passive: true }); window.addEventListener('resize', olc); kay(); olc();
  }
  };
  // Betik menünün hemen ardından çalışır; sayfanın kalanı hazır olunca başlıklar bağlanır
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', baslikSabitle); else baslikSabitle();

  render();
  // Yeni kayıt ekranında (?yeni / ?kopya ya da başlığı "Yeni …" olan form) menü hep ikon halinde gelir;
  // kayıtlı açık/kapalı tercihi değişmez, formdan çıkınca tercihe döner.
  const yeniMi = () => /[?&](yeni|kopya)(=|&|$)/.test(location.search) || /^Yeni\s/.test(document.title);
  let yeniOnce = yeniMi();
  if (!narrow() && read(KEY_OPEN, false) && !yeniOnce) setOpen(true, false);
  if (yeniOnce && app.classList.contains('is-nav-open')) setOpen(false, false);
  const yeniKontrol = () => {
    const y = yeniMi(); if (y === yeniOnce) return; yeniOnce = y;
    if (narrow()) return;
    if (y) setOpen(false, false); else if (read(KEY_OPEN, false)) setOpen(true, false);
  };
  const ttl = document.querySelector('title');
  if (ttl) new MutationObserver(yeniKontrol).observe(ttl, { childList: true, characterData: true, subtree: true });
  window.addEventListener('popstate', yeniKontrol);
  const etkin = menu.querySelector('.side-item.is-active');
  if (etkin) menu.scrollTop = Math.max(0, etkin.offsetTop - menu.clientHeight / 2);
})();
