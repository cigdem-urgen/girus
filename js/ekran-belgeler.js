/* =========================================================
   girus · Belge listeleri (motor: js/ekran.js)
   Fatura, irsaliye, müstahsil, SM makbuz ve dağıtım anahtarı listeleri.
   Kayıt formları kendi sayfalarındadır; ?yeni / ?id / ?kopya ile açılır.
   ========================================================= */
(() => {
  // Aynı sayfada form açılacaksa liste kurulmaz
  if (/[?&](yeni|id|kopya)\b/.test(location.search)) return;
  const O = window.ORTAK, X = window.EKRAN, E = window.EBELGE, F = window.FATURA, I = window.IRSALIYE, M = window.MUSTAHSIL, S = window.SMM;
  const { ISY, TARIH, arada, yilBasi, KALEM, kalem } = window.EORTAK, { toast, round2, read, write, fmt2 } = O;
  const git = (u) => { location.href = u; };
  // sil: (r) => silinemezse neden, silinirse '' ; yazdir: kaydı depodan çıkarır
  const islemler = (form, silinir, duzelir, cikar, ek = {}) => ({
    dugme: [{ id: 'yeni', ad: ek.yeni, ikon: 'plus', cls: 'btn--primary' }, { id: 'sil', ad: 'Sil', ikon: 'trash', tek: true, panelde: true, uygun: silinir }, { id: 'kopya', ad: 'Kopyala', ikon: 'copy', tek: true, kisa: true }, { id: 'bak', ad: 'Formda aç', ikon: 'eye', tek: true, panelde: true, uygun: (r) => !duzelir(r) }, { id: 'duzelt', ad: 'Düzelt', ikon: 'file', tek: true, uygun: duzelir }, ...(ek.dugme || [])],
    islem: {
      ...ek.islem,
      yeni: () => git(`${form}?yeni`), kopya: (c) => git(`${form}?kopya=${c.cur.id}`), duzelt: (c) => git(`${form}?id=${c.cur.id}`), bak: (c) => git(`${form}?id=${c.cur.id}&mod=incele`),
      async sil(c) { const r = c.cur, ad = r.no || r.kod; if (!(await c.sor({ baslik: `${ad} silinsin mi?`, metin: ek.silMetni || 'Bu işlem geri alınamaz.', onay: 'Sil', ikon: 'trash', cls: 'btn--danger' }))) return; cikar(r); c.yenile(); toast(`${ad} silindi`, 'success'); },
    },
  });
  const sirali = (l) => l.sort((a, b) => b.tarih.localeCompare(a.tarih) || b.no.localeCompare(a.no));
  const CARI = (ops) => ({ k: 'cari', ad: 'Cari', t: 'lk', ops }), HAR = (H) => ({ k: 'har', ad: 'Hareket', t: 'lk', ops: () => Object.entries(H).map(([v, n]) => ({ v, n })) });
  const stoklar = (L) => () => { const m = new Map(); L().forEach((r) => r.lines.forEach((l) => m.set(l.code, l.name))); return [...m].map(([v, n]) => ({ v, n })); };
  const uy = (r, f) => r.isyeri === f.isy && arada(r.tarih, f.tarih) && (!f.cari || r.cari === f.cari) && (!f.har || r.hareket === f.har) && (!f.stok || r.lines.some((l) => l.code === f.stok));

  if (F && document.body.dataset.ekran === 'fatura-listesi') X.tanim('fatura-listesi', () => ({
    baslik: 'Fatura İşlemleri', ikon: 'file', aciklama: 'Alış ve satış faturalarınız. Kalemleri görmek için satıra tıklayın.', araIpucu: 'Fatura no, cari…',
    sekme: [{ id: '', ad: 'Tümü' }, { id: 'Taslak', ad: 'Taslak', uyari: true }, { id: 'Onaylandı', ad: 'Onaylanan' }, { id: 'Gönderildi', ad: 'Gönderilen' }, { id: 'İptal', ad: 'İptal' }],
    alan: [ISY, TARIH(yilBasi), { k: 'tip', ad: 'Tip', t: 'sec', ops: [{ v: '', n: 'Tümü' }, 'Satış', 'Alış'], on: true }, CARI(() => E.cariler()), HAR(F.HAREKET), { k: 'stok', ad: 'Stok / Hizmet', t: 'lk', ops: stoklar(F.load) }],
    veri: (f, id) => sirali(F.load().filter((r) => uy(r, f) && (!f.tip || F.tipOf(r.hareket) === f.tip) && (!id || r.durum === id)).map((r) => ({ ...r, tip: F.tipOf(r.hareket), cariAd: E.cariAd(r.cari), hareketAd: F.HAREKET[r.hareket], toplam: round2(F.total(r)) }))),
    kolon: [{ k: 'tarih', ad: 'Belge Tarihi', w: 110, t: 'tarih' }, { k: 'no', ad: 'Belge No', w: 170 }, { k: 'tip', ad: 'Tip', w: 80, sec: true }, { k: 'cariAd', ad: 'Cari', w: 210 }, { k: 'hareketAd', ad: 'Hareket', w: 160, sec: true }, { k: 'vade', ad: 'Vade', w: 100, t: 'tarih' }, { k: 'toplam', ad: 'Genel Toplam', w: 130, t: 'para', top: true }, { k: 'durum', ad: 'Durum', w: 112, t: 'durum' }, { k: 'cari', ad: 'Cari Kodu', w: 100, gizli: true }, { k: 'hareket', ad: 'Hareket Kodu', w: 110, gizli: true }, { k: 'para', ad: 'Döviz', w: 80, sec: true, gizli: true }, { k: 'kur', ad: 'Kur', w: 90, t: 'num', gizli: true }, { k: 'kaynak', ad: 'Kaynak', w: 100, sec: true, gizli: true }, { k: 'irs', ad: 'İrsaliye No', w: 170, gizli: true }, { k: 'id', ad: 'Id', w: 70, gizli: true }],
    detay: { baslik: 'Kalemler', kolon: KALEM, veri: kalem },
    ...islemler('index.html', (r) => r.durum === 'Taslak', (r) => r.durum === 'Taslak', (r) => { F.save(F.load().filter((x) => x.id !== r.id)); if (r.irs) { const n = String(r.irs).split(/,\s*/), l = I.load(); l.forEach((x) => { if (n.includes(x.no)) x.durum = 'İrsaliye'; }); I.save(l); } }, { yeni: 'Yeni Fatura', dugme: [{ id: 'iptal', ad: 'Faturayı iptal et', ikon: 'x', tek: true, panelde: true, uygun: (r) => r.tip === 'Satış' && ['Onaylandı', 'Gönderildi'].includes(r.durum) }], islem: { iptal: (c) => git(`fatura-iptal.html?yeni&belge=${encodeURIComponent(c.cur.no)}`) }, silMetni: 'Fatura kalıcı olarak silinir. İrsaliyeden geldiyse irsaliyesi yeniden faturalanabilir olur.' }),
  }));

  if (window.FATURAIPTAL) X.tanim('iptal-listesi', () => ({
    baslik: 'Fatura İptal', ikon: 'receipt', aciklama: 'İptal ettiğiniz faturalar. Nedeni ve oluşan kayıtları görmek için satıra tıklayın.', araIpucu: 'Belge no, cari, neden…',
    sekme: [{ id: '', ad: 'Tümü' }, { id: 'e-Fatura', ad: 'e-Fatura' }, { id: 'e-Arşiv', ad: 'e-Arşiv' }],
    alan: [ISY, { ...TARIH(yilBasi), ad: 'İptal Tarihi' }, CARI(() => E.cariler()), { k: 'ters', ad: 'Ters Kayıt', t: 'sec', ops: [{ v: '', n: 'Tümü' }, 'Var', 'Yok'] }],
    veri: (f, id) => window.FATURAIPTAL.load().map((r) => ({ ...r, cariAd: E.cariAd(r.cari), tersAd: r.ters ? 'Var' : 'Yok' })).filter((r) => r.isyeri === f.isy && arada(r.iptal, f.tarih) && (!f.cari || r.cari === f.cari) && (!f.ters || r.tersAd === f.ters) && (!id || r.esekil === id)).sort((a, b) => b.iptal.localeCompare(a.iptal) || b.id - a.id),
    kolon: [{ k: 'iptal', ad: 'İptal Tarihi', w: 110, t: 'tarih' }, { k: 'no', ad: 'Belge No', w: 170 }, { k: 'cariAd', ad: 'Cari', w: 200 }, { k: 'neden', ad: 'İptal Nedeni', w: 330 }, { k: 'top', ad: 'Genel Toplam', w: 130, t: 'para', top: true }, { k: 'esekil', ad: 'e-Belge', w: 96, sec: true }, { k: 'tersAd', ad: 'Ters Kayıt', w: 96, sec: true }, { k: 'tarih', ad: 'Belge Tarihi', w: 110, t: 'tarih', gizli: true }, { k: 'edurum', ad: 'İptal Öncesi Durum', w: 140, t: 'durum', gizli: true }, { k: 'kaynak', ad: 'Kaynak', w: 100, sec: true, gizli: true }, { k: 'cari', ad: 'Cari Kodu', w: 100, gizli: true }, { k: 'id', ad: 'Id', w: 70, gizli: true }],
    detay: { baslik: 'Oluşan Kayıtlar', veri: (r) => r.ent || [], kolon: [{ k: 'tur', ad: 'Tür', w: 180 }, { k: 'no', ad: 'Belge No', w: 140 }, { k: 'aciklama', ad: 'Açıklama', w: 280 }, { k: 'durum', ad: 'Durum', w: 110, t: 'durum' }] },
    dugme: [{ id: 'yeni', ad: 'Fatura İptal Et', ikon: 'plus', cls: 'btn--primary' }, { id: 'bak', ad: 'Formda aç', ikon: 'eye', tek: true, panelde: true }],
    islem: { yeni: () => git('fatura-iptal.html?yeni'), bak: (c) => git(`fatura-iptal.html?id=${c.cur.id}`) },
  }));

  if (document.body.dataset.ekran === 'irsaliye-listesi') { const acik = (r) => r.durum === 'İrsaliye' && (E.yon(r.hareket) === 'Alış' || ['Hazır', 'Hatalı'].includes(E.durum('irsaliye', r))); X.tanim('irsaliye-listesi', () => ({
    baslik: 'İrsaliye İşlemleri', ikon: 'truck', aciklama: 'Alış ve satış irsaliyeleriniz. Kalemleri görmek için satıra tıklayın.', araIpucu: 'İrsaliye no, cari…',
    sekme: [{ id: 'İrsaliye', ad: 'Faturalanmamış' }, { id: 'Faturalandı', ad: 'Faturalanan' }, { id: '', ad: 'Tümü' }], alan: [ISY, TARIH(yilBasi), { k: 'tip', ad: 'Tip', t: 'sec', ops: [{ v: '', n: 'Tümü' }, 'Satış', 'Alış'], on: true }, CARI(() => E.cariler()), HAR(I.HAREKET), { k: 'stok', ad: 'Stok', t: 'lk', ops: stoklar(I.load) }],
    veri: (f, id) => sirali(I.load().filter((r) => uy(r, f) && (!f.tip || E.yon(r.hareket) === f.tip) && (!id || r.durum === id)).map((r) => ({ ...r, tip: E.yon(r.hareket), cariAd: E.cariAd(r.cari), hareketAd: I.HAREKET[r.hareket], toplam: round2(I.total(r)), ed: E.yon(r.hareket) === 'Alış' ? '' : E.durum('irsaliye', r) }))),
    kolon: [{ k: 'tarih', ad: 'Belge Tarihi', w: 110, t: 'tarih' }, { k: 'no', ad: 'Belge No', w: 170 }, { k: 'cariAd', ad: 'Cari', w: 210 }, { k: 'hareketAd', ad: 'Hareket', w: 180, sec: true }, { k: 'toplam', ad: 'Genel Toplam', w: 130, t: 'para', top: true }, { k: 'durum', ad: 'Fatura Durumu', w: 120, t: 'durum' }, { k: 'ed', ad: 'e-İrsaliye', w: 126, t: 'durum' }, { k: 'tip', ad: 'Tip', w: 80, sec: true, gizli: true }, { k: 'cari', ad: 'Cari Kodu', w: 100, gizli: true }, { k: 'hareket', ad: 'Hareket Kodu', w: 110, gizli: true }, { k: 'para', ad: 'Döviz', w: 80, sec: true, gizli: true }, { k: 'kur', ad: 'Kur', w: 90, t: 'num', gizli: true }, { k: 'id', ad: 'Id', w: 70, gizli: true }],
    detay: { baslik: 'Kalemler', kolon: KALEM, veri: kalem }, ...islemler('irsaliye-giris.html', acik, acik, (r) => I.save(I.load().filter((x) => x.id !== r.id)), { yeni: 'Yeni İrsaliye' }),
  })); }

  const makbuz = (k, D, ad, H, form, sonAd, sonK, ek) => X.tanim(k, () => ({
    baslik: ad, ikon: 'receipt', araIpucu: 'Makbuz no, cari…', ...ek, sekme: [{ id: '', ad: 'Tümü' }, { id: 'Hazır', ad: 'Hazır' }, { id: 'Gönderildi', ad: 'Gönderilen' }, { id: 'Onaylandı', ad: 'Onaylanan' }, { id: 'İptal', ad: 'İptal' }],
    alan: [ISY, TARIH(yilBasi), CARI(() => Object.entries(H).map(([v, n]) => ({ v, n }))), HAR(D.HAREKET)],
    veri: (f, id) => sirali(D.load().filter((r) => uy(r, f) && (!id || r.durum === id)).map((r) => { const c = D.calc(r); return { ...r, cariAd: H[r.cari], hareketAd: D.HAREKET[r.hareket], mal: c.mal, kes: round2(c.mal - c[sonK]), son: c[sonK] }; })),
    kolon: [{ k: 'tarih', ad: 'Belge Tarihi', w: 110, t: 'tarih' }, { k: 'no', ad: 'Belge No', w: 170 }, { k: 'cariAd', ad: 'Cari', w: 200 }, { k: 'hareketAd', ad: 'Hareket', w: 220, sec: true }, { k: 'mal', ad: 'Mal Tutarı', w: 130, t: 'para', top: true }, { k: 'son', ad: sonAd, w: 150, t: 'para', top: true }, { k: 'durum', ad: 'Durum', w: 116, t: 'durum' }, { k: 'cari', ad: 'Cari Kodu', w: 100, gizli: true }, { k: 'aciklama', ad: 'Açıklama', w: 200, gizli: true }, { k: 'id', ad: 'Id', w: 70, gizli: true }],
    detay: { baslik: 'Kalemler', kolon: KALEM, veri: kalem }, ...islemler(form, (r) => r.durum === 'Hazır', (r) => r.durum === 'Hazır', (r) => D.save(D.load().filter((x) => x.id !== r.id)), { yeni: 'Yeni Makbuz' }),
  }));
  if (M) makbuz('mustahsil-listesi', M, 'Müstahsil Makbuz İşlemleri', M.URETICI, 'mustahsil.html', 'Ödenecek', 'odenecek', { aciklama: 'Çiftçiden yapılan alımların makbuzları. Kalemleri görmek için satıra tıklayın.' });
  if (S) makbuz('smm-listesi', S, 'SM Makbuz İşlemleri', S.CARI, 'sm-makbuz.html', 'Tahsil Edilen', 'tahsil', { aciklama: 'Serbest meslek makbuzlarınız. Kalemleri görmek için satıra tıklayın.' });

  if (window.DAGITIM) { const D = window.DAGITIM; X.tanim('dagitim-listesi', () => ({
    baslik: 'Dağıtım Anahtarı', ikon: 'layers', aciklama: 'Bir tutarı muhasebe ve hizmet kartlarına bölen şablonlar. Dağılımı görmek için satıra tıklayın.', araIpucu: 'Anahtar kodu ya da açıklama', sekme: [{ id: '', ad: 'Tümü' }, { id: 'Oran', ad: 'Orana göre' }, { id: 'Miktar', ad: 'Miktara göre' }],
    veri: (f, id) => D.load().filter((r) => !id || r.tip === id).sort((a, b) => b.id - a.id).map((r) => ({ ...r, ad: r.kod })), kolon: [{ k: 'kod', ad: 'Anahtar Kodu', w: 160 }, { k: 'aciklama', ad: 'Açıklama', w: 360 }, { k: 'tip', ad: 'Dağıtım Tipi', w: 120, sec: true }, { k: 'say', ad: 'Satır', w: 80, t: 'adet', get: (r) => r.lines.length }, { k: 'isyeri', ad: 'İşyeri', w: 110, sec: true }, { k: 'id', ad: 'Id', w: 70, gizli: true }],
    detay: { baslik: 'Dağılım', veri: (r) => r.lines.map((l) => ({ ...l, pay: D.pay(r, l), ggt: D.ggTip(l.gg) })), kolon: [{ k: 'name', ad: 'Kart', w: 200 }, { k: 'kod', ad: 'Kart Kodu', w: 120 }, { k: 'kalem', ad: 'Kalem Adı', w: 150 }, { k: 'gg', ad: 'Gelir Gider Kodu', w: 130 }, { k: 'ggt', ad: 'Tipi', w: 80 }, { k: 'pay', ad: 'Pay', w: 90, t: 'yuzde' }] },
    ...islemler('dagitim-anahtari.html', () => true, () => true, (r) => D.save(D.load().filter((x) => x.id !== r.id)), { yeni: 'Yeni Anahtar' }),
  })); }
})();
