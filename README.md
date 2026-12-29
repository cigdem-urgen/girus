# girus · Fatura Oluştur

girusTİCARİ **Fatura Oluştur** ekranının HTML/CSS/JS arayüz prototipi. Herhangi bir kurulum ya da build gerektirmez.

## Çalıştırma

`index.html` dosyasını tarayıcıda açmanız yeterli. Yerel sunucu ile açmak isterseniz:

```bash
python3 -m http.server 8080
```

Ardından tarayıcıda http://localhost:8080 adresini açın.

GitHub Pages ile yayınlamak için: **Settings → Pages → Branch: main / root**.

## Klasör yapısı

```
index.html        Sayfa iskeleti ve ikon seti (inline SVG sprite)
css/styles.css    Tasarım değişkenleri (renk, ölçü) ve tüm bileşen stilleri
js/app.js         Kalem tablosu, tutar hesabı, sekmeler, menüler
```

## Ekrandakiler

- **Sol menü:** daraltılabilir (alttaki « butonu)
- **Üst bar:** konum (breadcrumb), açık sayfa sekmesi, arama, bildirim, yardım, uygulamalar, kullanıcı
- **Sekmeler:** Fatura Bilgileri · Genel Bilgiler · Açıklamalar · e-Belge Bilgileri · Araç Bilgileri
- **Temel / Cari / Ödeme bilgileri:** vade günü ile vade tarihi birbirine bağlı; para birimi seçilince kur dolar
- **Fatura Kalemleri:** satır ekleme, stok/hizmet ekleme, satır kopyalama ve silme, toplu işlemler, arama, tam ekran; hücreler düzenlenebilir
- **İskonto ve Notlar:** iskonto kodu seçilince oran dolar; açıklamalarda karakter sayacı var
- **Tutar Bilgileri:** her değişiklikte yeniden hesaplanır

## Tutar hesabı

| Alan | Formül |
|---|---|
| Satır tutarı | Miktar × Birim Fiyat × (1 − Satır İskontosu) |
| Mal Tutar | Satır tutarlarının toplamı |
| İskonto Tutar | Belge iskontoları kademeli uygulanır: Kod1 → Kod2 → Kod3 → Fat.Altı |
| KDV Tutar | Her satırın iskonto sonrası payı × satırın KDV oranı |
| Genel Toplam | Mal Tutar − İskonto + KDV |

> Not: Bu ekran sadece arayüz prototipidir. Kayıt, önizleme ve fatura oluşturma butonları şimdilik yalnızca bildirim gösterir, bir servise bağlı değildir.

## Diğer ekranlar (İrsaliye-Fatura Yönetimi)

| Ekran | Sayfa | Betik |
|---|---|---|
| Hızlı Müstahsil Girişi | `hizli-mustahsil.html` | `js/hizli-mustahsil.js`, veri: `js/mustahsil-data.js` |
| SM Makbuz İşlemleri | `sm-makbuz.html` | `js/sm-makbuz.js` |
| Hızlı Satış Oluştur | `hizli-satis.html` | `js/hizli-satis.js`, sipariş verisi: `js/siparis-data.js` |
| Dağıtım Anahtarı | `dagitim-anahtari.html` | `js/dagitim-anahtari.js` |

Yeni ekranlar ortak davranışları (`toast`, sarı alan listesi, biçimler) `js/ortak.js` dosyasından alır.

### e-Belge ve rapor ekranları

e-Fatura, e-İrsaliye, e-Müstahsil ve Rapor menülerindeki sayfalar `js/ekran.js` motoruyla kurulur; sayfa `<body data-ekran="...">` ile tanımını seçer.

| Dosya | İçerik |
|---|---|
| `js/ekran-belgeler.js` | Fatura, irsaliye, müstahsil, SM makbuz ve dağıtım anahtarı listeleri |
| `js/daralt.js` | Özet satırına inen filtre/ayar kartları (`data-daralt`) |
| `js/ekran-efatura.js` | e-Fatura / e-Arşiv ekranları, mükellef güncelleme |
| `js/ekran-eirsaliye.js` | e-İrsaliye ve e-Müstahsil ekranları |
| `js/ekran-rapor.js` | İrsaliye, fatura, vergi ve müstahsil raporları |
| `js/e-belge-data.js` | Mükellefler, e-durumlar, gelen kutuları, yanıtlar, loglar (örnek) |
| `js/ekran-izleme.js` | Hızlı Bilgi İzleme ekranları |
| `js/stok-data.js` | Stok kartları, stok fişleri, seriler; miktar ve maliyet hesabı |
| `js/ekran-stok.js` | Stok hareket, dönüştürme, kit, seri ve depo sayımı ekranları |
| `js/tanim-data.js` | Tanım kayıtları (stok kartı, depo, birim, fiyat listesi…) ve barkod çizimi |
| `js/ekran-tanim.js` | Ortak kayıt formu ve Sabit Tanımlar ekranları |
| `js/ekran-fiyat.js` | Fiyat listeleri ve hızlı fiyat |
| `js/ekran-maliyet.js` | Maliyetlendirme, maliyet izleme ve muhasebe fişleri |
| `js/ekran-barkod.js` | Barkod tanımları ve etiket yazdırma |
| `js/ekran-stok-rapor.js` | Stok raporları (envanter, ekstre, SMM, devir hızı…) |
| `js/siparis-data.js` | Satış/alış siparişi, teklif, talep ve talep formu kayıtları; `SIPARIS.fiyat()` carinin fiyat listesinden fiyat bulur |
| `js/ekran-siparis.js` | Satış Siparişi ve Satınalma ekranları, kapamalar, raporlar, nakliye tanımları |
| `js/finans-data.js` | Finans fişleri, çek/senet, kredi ve eşleme kayıtları; bütün bakiyeler `FINANS.yevmiye()` satırlarından hesaplanır |
| `js/ekran-finans.js` | Finans fişi, eşleme, çek/senet, banka aktarımı, kur değerleme ve kredi ekranları |
| `js/ekran-finans-rapor.js` | Cari, kasa, banka, çek/senet, kredi ve nakit akış raporları |
| `js/ekran-finans-tanim.js` | Cari, kasa, banka, risk, çek/senet ve nakit tanımları |
| `js/sistem-data.js` | Sistem tanımlarının ilk kayıtları, modül parametreleri (`TANIM.param()`), günlük kurlar |
| `js/ekran-sistem.js` | Genel Sistem Tanımları |
| `js/ekran-dinamik.js` | Dinamik listeler (`dinamik-liste.html?k=fatura`) |
| `js/ekran-muhasebe.js` | Muhasebe fişleri, kilit, madde no, e-Defter, yansıtma, dönem sonu, enflasyon düzeltme, hesap planı |
| `js/ekran-muhasebe-rapor.js` | Defterler, mizan, beyannameler, gelir tablosu ve bilanço |

Belge zinciri: talep formu → satınalma talebi → teklif → sipariş → irsaliye → fatura. Her belge kaynağının numarasını taşır.

### Ekran düzeni kuralları

- Sekmeler ve sayıları, süzdükleri listenin üstünde durur; arama ve filtreler liste araç çubuğundadır, anında uygulanır ("Ara" düğmesi yok).
- Az kullanılan filtreler "Filtreler" panelindedir; etkin olanlar etiket olarak görünür.
- Tek kayıt işlemleri satırda ve ayrıntı panelinde, toplu işlemler seçim yapılınca çıkan çubuktadır.
- Silme, satırda değil ayrıntı panelindedir ve onay ister.

`js/fatura-liste.js` ve `js/irsaliye-liste.js` artık kullanılmıyor; silinebilir.
