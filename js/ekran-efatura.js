/* =========================================================
   girus · e-Fatura / e-Arşiv Fatura ekranları (motor: js/ekran.js)
   ========================================================= */
(() => {
  const O = window.ORTAK, E = window.EBELGE, F = window.FATURA, X = window.EKRAN;
  const { $, $$, esc, toast, today, fmt2, money, fmtDate, round2 } = O;
  // Bütün listelerde ortak alanlar
  const ISY = { k: 'isy', ad: 'İşyeri', t: 'lk', req: true, ops: E.ISYERI, def: 'ZDTEST', on: true };
  const arada = (v, [a, b] = []) => (!a || v >= a) && (!b || v <= b);
  const ayBasi = () => [today().slice(0, 8) + '01', today()], sonAy = () => [E.gun(-30), today()], yilBasi = () => [today().slice(0, 4) + '-01-01', today()];
  const TARIH = (def = sonAy, ad = 'Belge Tarihi') => ({ k: 'tarih', ad, t: 'tarih2', def });
  const KALEM = [{ k: 'sira', ad: 'Sıra', w: 64 }, { k: 'tip', ad: 'Tip', w: 104 }, { k: 'code', ad: 'Stok/Muhasebe Kodu', w: 160 }, { k: 'name', ad: 'Stok/Muhasebe Adı', w: 270 }, { k: 'depot', ad: 'Depo', w: 76 }, { k: 'qty', ad: 'Miktar', w: 90, t: 'num' }, { k: 'unit', ad: 'Birim', w: 70 }, { k: 'price', ad: 'Birim Fiyat', w: 110, t: 'para' }, { k: 'tutar', ad: 'Tutar', w: 120, t: 'para' }];
  const kalem = (r) => r.lines.map((l, i) => ({ ...l, sira: (i + 1) * 10, tip: l.tip || (l.muh ? 'Muhasebe' : 'Stok'), tutar: round2((l.mal || l.qty * l.price)) }));
  window.EORTAK = { ISY, TARIH, arada, ayBasi, sonAy, yilBasi, KALEM, kalem };

  // Gelen e-Faturadan alış faturası kaydı
  function donustur(ctx, r, hareket, cari) {
    const h = E.hesap(r);
    return F.add({ isyeri: r.isyeri, hareket, tip: F.tipOf(hareket), cari, tarih: r.tarih, vade: r.tarih, no: r.no, para: r.para, kur: r.kur, kaynak: 'e-Fatura', irs: '', durum: 'Onaylandı', total: h.top,
      lines: r.lines.map((l) => ({ code: l.kart, name: l.kartAd, depot: E.STOK.some((s) => s.v === l.kart) ? 'DP001' : '', unit: l.birim, qty: l.qty, price: round2(l.price * (1 - l.isk / 100)), ...(E.STOK.some((s) => s.v === l.kart) ? {} : { muh: true }) })) });
  }

  /* ---------- e-Fatura Gönderim ---------- */
  // Seçilenleri onay penceresiyle gönderir; hatalı belgeye önce yeni ETTN verilir
  async function gonder(ctx, s, ad, sonra) {
    const gc = s.map((r) => E.gecisEngel(r)).find(Boolean); if (gc) return toast(gc, 'error');
    const v = await ctx.sor({ baslik: `${s.length} ${ad} gönderilsin mi?`, metin: 'Belgeler GİB’e iletilir, gönderilen belge değiştirilemez.', liste: s.map((r) => `${r.no} · ${r.cariAd} · ${money(r.toplam, r.para)}`), alan: [{ k: 'ek', ad: 'Belge notu (isteğe bağlı)', t: 'uzun' }], onay: 'Gönder', ikon: 'upload' });
    if (!v) return;
    s.forEach((r) => { if (r.eDurum === 'Hatalı') E.yenile(r.tur, r.id); E.durumYaz(r.tur, r.id, r.tur === 'irsaliye' ? 'Onay Bekliyor' : 'Gönderildi', { gonderim: E.simdi(), ...(v.ek ? { ek: v.ek } : {}) }); });
    ctx.yenile(); ctx.sonuc(`${s.length} ${ad} gönderildi`, [], sonra);
  }
  window.EORTAK.gonder = gonder;
  X.tanim('e-fatura-gonderim', () => ({
    baslik: 'e-Fatura Gönderim', ikon: 'upload', aciklama: 'Hazır faturaları GİB’e e-Fatura ya da e-Arşiv olarak gönderin.', araIpucu: 'Fatura no, cari…',
    sekme: [{ id: 'e-Fatura', ad: 'e-Fatura' }, { id: 'e-Arşiv', ad: 'e-Arşiv' }, { id: 'hata', ad: 'Hatalı', uyari: true }],
    alan: [ISY, TARIH(), { k: 'cari', ad: 'Cari', t: 'lk', ops: () => E.cariler('120') }],
    dugme: [{ id: 'gonder', ad: 'Gönder', ikon: 'upload', cls: 'btn--primary', secim: true, sekme: ['e-Fatura', 'e-Arşiv'] }, { id: 'yeniden', ad: 'Yeni ETTN ile yeniden gönder', ikon: 'refresh', cls: 'btn--primary', secim: true, sekme: ['hata'] }], secim: true,
    bos: (id) => (id === 'hata' ? 'Hatalı fatura yok' : `Gönderilecek ${id} yok`),
    veri: (f, id) => {
      const b = F.load().reduce((m, r) => { if (r.durum !== 'İptal') m[r.cari] = (m[r.cari] || 0) + (F.tipOf(r.hareket) === 'Satış' ? 1 : -1) * F.total(r) * (r.kur || 1); return m; }, {});
      return E.belgeler('fatura').filter((r) => r.isyeri === f.isy && (id === 'hata' ? r.eDurum === 'Hatalı' : r.eDurum === 'Hazır' && r.sekil === id) && (!f.cari || r.cari === f.cari) && arada(r.tarih, f.tarih)).sort((a, c) => c.id - a.id).map((r) => ({ ...r, bakiye: round2(b[r.cari] || 0) }));
    },
    kolonlar: (f, id) => KOL.filter((c) => (c.k === 'hata' || c.k === 'sekil' ? id === 'hata' : c.k === 'eDurum' ? false : c.k !== 'senaryo' || id !== 'hata')), kolon: KOL, detay: { baslik: 'Kalemler', kolon: KALEM, veri: kalem },
    islem: { gonder: (ctx) => gonder(ctx, ctx.secili(), ctx.ara, ['Durumlarını gör', 'e-fatura-durum-sorgulama.html']), yeniden: (ctx) => gonder(ctx, ctx.secili(), 'fatura', ['Durumlarını gör', 'e-fatura-durum-sorgulama.html']) },
  }));
  const KOL = [{ k: 'hata', ad: 'Hata', w: 270 }, { k: 'sekil', ad: 'e-Belge Şekli', w: 116, sec: true }, { k: 'eDurum', ad: 'GİB Durumu', w: 116, t: 'durum' }, { k: 'mailG', ad: 'Mail Gönderim', w: 120, sec: true, get: (r) => (r.mail ? 'Var' : 'Yok'), gizli: true }, { k: 'senaryo', ad: 'Senaryo', w: 130, sec: true }, { k: 'isyeri', ad: 'İşyeri Kodu', w: 100, gizli: true }, { k: 'hareket', ad: 'Hareket Kodu', w: 110 }, { k: 'tarih', ad: 'Belge Tarihi', w: 110, t: 'tarih' }, { k: 'no', ad: 'Fatura No', w: 178 }, { k: 'cari', ad: 'Hesap Kodu', w: 100, gizli: true }, { k: 'cariAd', ad: 'Hesap Adı', w: 190 }, { k: 'para', ad: 'Para Birimi', w: 90, sec: true, gizli: true }, { k: 'kur', ad: 'Kur', w: 90, t: 'num', gizli: true }, { k: 'vade', ad: 'Vade Tarihi', w: 110, t: 'tarih', gizli: true }, { k: 'toplam', ad: 'Genel Toplam', w: 130, t: 'para', top: true }, { k: 'mail', ad: 'Mail Adresi', w: 200, gizli: true }, { k: 'bakiye', ad: 'Cari Bakiye (TL)', w: 130, t: 'num', gizli: true }];

  /* ---------- Gelen e-Faturalar ---------- */
  const AK = [{ k: 'durum', ad: 'ERP Durumu', w: 116, t: 'durum' }, { k: 'portal', ad: 'Portal Durumu', w: 116, t: 'durum' }, { k: 'onay', ad: 'Onay Durumu', w: 116, t: 'durum' }, { k: 'isyeri', ad: 'İşyeri Kodu', w: 100, gizli: true }, { k: 'say', ad: 'Kalem Sayısı', w: 100, get: (r) => r.lines.length, gizli: true }, { k: 'tip', ad: 'Fatura Tipi', w: 100, sec: true }, { k: 'senaryo', ad: 'Senaryo', w: 126, sec: true }, { k: 'tarih', ad: 'Fatura Tarihi', w: 110, t: 'tarih' }, { k: 'no', ad: 'Fatura No', w: 178 }, { k: 'satici', ad: 'Satıcı Adı', w: 240 }, { k: 'il', ad: 'Satıcı İl', w: 100, gizli: true }, { k: 'vkn', ad: 'Satıcı VKN', w: 110 }, { k: 'net', ad: 'Net Mal Tutar', w: 130, t: 'para', get: (r) => E.hesap(r).net, gizli: true }, { k: 'kdvT', ad: 'Toplam KDV', w: 120, t: 'para', get: (r) => E.hesap(r).kdv, gizli: true }, { k: 'odenecek', ad: 'Ödenecek Tutar', w: 130, t: 'para', get: (r) => E.hesap(r).top, top: true }, { k: 'mesaj', ad: 'Red/Kabul Mesajı', w: 220 }, { k: 'ettn', ad: 'ETTN', w: 300, gizli: true }];
  const GK = [{ k: 'sira', ad: 'Sıra No', w: 80 }, { k: 'ad', ad: 'Mal/Hizmet Adı', w: 240 }, { k: 'ref', ad: 'Müşteri Referans Kod', w: 160 }, { k: 'birim', ad: 'Birim', w: 80 }, { k: 'qty', ad: 'Miktar', w: 90, t: 'num' }, { k: 'price', ad: 'Birim Fiyat', w: 110, t: 'para' }, { k: 'mal', ad: 'Mal Tutar', w: 120, t: 'para', get: (l) => round2((l.mal || l.qty * l.price)) }, { k: 'isk', ad: 'İsk. Oranı', w: 90, t: 'yuzde' }, { k: 'iskT', ad: 'İsk. Tutarı', w: 110, t: 'para', get: (l) => round2((l.mal || l.qty * l.price) - E.lnTutar(l)) }, { k: 'kdv', ad: 'KDV Oranı', w: 90, t: 'yuzde' }];
  const gkalem = (r) => r.lines.map((l, i) => ({ ...l, sira: i + 1 }));
  const alinanlar = () => E.alinan.load().map((r) => ({ ...r, ettn: E.ettn('alinan', r.id) }));
  function alinanYaz(ids, deg) { const l = E.alinan.load(); l.filter((r) => ids.includes(r.id)).forEach((r) => Object.assign(r, deg)); E.alinan.save(l); }
  X.tanim('e-fatura-alim', () => {
    let yeni = [];
    return {
      baslik: 'e-Fatura Alım', ikon: 'download', aciklama: 'Portala gelen e-Faturaları alın; ticari faturalara kabul ya da red yanıtı verin.', araIpucu: 'Fatura no, satıcı, ETTN…',
      sekme: [{ id: 'bekle', ad: 'Yanıt bekleyen', uyari: true }, { id: 'yanit', ad: 'Yanıtlanan' }, { id: 'temel', ad: 'Yanıt gerekmeyen' }], alan: [ISY, TARIH(sonAy, 'Fatura Tarihi')],
      dugme: [{ id: 'al', ad: 'Yeni Faturaları Al', ikon: 'download', cls: 'btn--primary' }, { id: 'red', ad: 'Red', ikon: 'x', secim: true, sekme: ['bekle'] }, { id: 'kabul', ad: 'Kabul', ikon: 'check', cls: 'btn--primary', secim: true, sekme: ['bekle'] }], secim: true, secilemez: (r) => (r.onay === 'Bekliyor' ? '' : 'Bu faturaya yanıt verilmez'), bos: (id) => (id === 'bekle' ? 'Yanıt bekleyen fatura yok' : 'Fatura yok'),
      veri: (f, id) => alinanlar().filter((r) => r.alindi && r.isyeri === f.isy && arada(r.tarih, f.tarih) && (id === 'bekle' ? r.onay === 'Bekliyor' : id === 'temel' ? !r.onay : r.onay && r.onay !== 'Bekliyor')).sort((a, b) => b.id - a.id).map((r) => ({ ...r, portal: yeni.includes(r.id) ? 'Yeni' : 'Alındı' })),
      kolonlar: (f, id) => AK.filter((c) => (c.k === 'mesaj' || c.k === 'onay' ? id === 'yanit' : c.k !== 'senaryo')), kolon: AK, detay: { baslik: 'Kalemler', kolon: GK, veri: gkalem },
      islem: {
        al(ctx) { const y = E.alinan.load().filter((r) => !r.alindi && r.isyeri === ctx.f.isy); yeni = y.map((r) => r.id); alinanYaz(yeni, { alindi: true }); ctx.yenile(); if (y.length) ctx.sonuc(`${y.length} yeni fatura alındı`, y.map((r) => `${r.no} · ${r.satici}`), ['Faturaya dönüştür', 'alinan-efaturalar.html']); else toast('Yeni fatura yok'); },
        kabul: (ctx) => yanit(ctx, 'Kabul'), red: (ctx) => yanit(ctx, 'Red'),
      },
    };
  });
  async function yanit(ctx, d) {
    const s = ctx.secili(), red = d === 'Red', v = await ctx.sor({ baslik: `${s.length} fatura ${red ? 'reddedilsin' : 'kabul edilsin'} mi?`, metin: 'Yanıt satıcıya iletilir ve sonradan değiştirilemez.', liste: s.map((r) => `${r.no} · ${r.satici}`), alan: [{ k: 'm', ad: red ? 'Red nedeni' : 'Mesaj (isteğe bağlı)', t: 'uzun', req: red }], onay: red ? 'Reddet' : 'Kabul Et', ikon: red ? 'x' : 'check', cls: red ? 'btn--danger' : 'btn--primary' });
    if (!v) return; alinanYaz(s.map((r) => r.id), { onay: d, mesaj: v.m }); ctx.yenile(); toast(`${s.length} fatura ${red ? 'reddedildi' : 'kabul edildi'}`, 'success');
  }

  /* ---------- Alınan e-Faturalar ---------- */
  X.tanim('alinan-efaturalar', () => ({
    baslik: 'Alınan e-Faturalar', ikon: 'file', aciklama: 'Alınan faturaları stok ve muhasebe kartlarıyla eşleyip alış faturasına dönüştürün.', araIpucu: 'Fatura no, satıcı…',
    sekme: [{ id: 'yap', ad: 'İşlenecek' }, { id: 'bitti', ad: 'Faturaya dönüşen' }, { id: 'red', ad: 'Reddedilen' }], alan: [ISY, TARIH()], bos: (id) => (id === 'yap' ? 'İşlenecek fatura yok' : 'Fatura yok'),
    dugme: [{ id: 'duzelt', ad: 'Faturaya dönüştür', ikon: 'check', tek: true, uygun: (r) => r.durum !== 'Faturalandı' && r.onay !== 'Red' }],
    veri: (f, id) => alinanlar().filter((r) => r.alindi && r.isyeri === f.isy && arada(r.tarih, f.tarih) && id === (r.durum === 'Faturalandı' ? 'bitti' : r.onay === 'Red' ? 'red' : 'yap')).sort((a, b) => b.id - a.id),
    kolon: [{ k: 'tarih', ad: 'Belge Tarihi', w: 110, t: 'tarih' }, { k: 'no', ad: 'Fatura No', w: 178 }, { k: 'satici', ad: 'Satıcı', w: 240 }, { k: 'onay', ad: 'Onay Durumu', w: 116, t: 'durum' }, { k: 'top', ad: 'Ödenecek Tutar', w: 130, t: 'para', get: (r) => E.hesap(r).top, top: true }, { k: 'hareket', ad: 'Hareket Kodu', w: 110, gizli: true }, { k: 'cari', ad: 'Cari Kodu', w: 100, gizli: true }, { k: 'il', ad: 'Satıcı İl', w: 100, gizli: true }, { k: 'vkn', ad: 'Satıcı VKN', w: 110, gizli: true }, { k: 'tip', ad: 'Fatura Tipi', w: 100, sec: true }, { k: 'senaryo', ad: 'Senaryo', w: 126, sec: true, gizli: true }, { k: 'id', ad: 'Kaynak Fatura ID', w: 130, gizli: true }],
    detay: { baslik: 'Kalemler', kolon: [GK[0], { k: 'kart', ad: 'Kart Kodu', w: 150 }, ...GK.slice(1)], veri: gkalem }, islem: { duzelt },
  }));
  const KARTLAR = () => [...E.STOK, ...E.MUH];
  function duzelt(ctx) {
    const r = ctx.cur; if (!r) return;
    const h = E.hesap(r), har = r.hareket || 'FTA-201', cari = r.cari || E.vknCari(r.vkn);
    const lines = r.lines.map((l) => ({ ...l }));
    const topla = (p) => { Object.assign(r, { hareket: $('#dHar', p).value.trim(), cari: $('#dCari', p).value.trim() }); };
    const kaydet = (p) => { topla(p); alinanYaz([r.id], { hareket: r.hareket, cari: r.cari, lines }); };
    ctx.cekmece({ baslik: `Alış faturasına dönüştür · ${r.no}`, alt: `${r.satici} · ${fmtDate(r.tarih)} · ${money(h.top, r.para)}`, genis: true,
      ops: { dHar: () => Object.entries(F.HAREKET).filter(([k]) => F.tipOf(k) === 'Alış').map(([v, n]) => ({ v, n })), dCari: () => E.cariler(r.tip === 'İade' ? '120' : '320'), dKart: KARTLAR },
      html: `<div class="form form--drawer"><label class="form__label is-required" for="dHar">Hareket Kodu</label><div class="form__fields">${ctx.lkBox('dHar', 'Hareket Kodu', true, har)}${ctx.oku('dHar', 'Hareket adı', true)}</div><label class="form__label is-required" for="dCari">Cari Kodu</label><div class="form__fields">${ctx.lkBox('dCari', 'Cari Kodu', true, cari)}${ctx.oku('dCari', 'Cari adı', true)}</div></div><h3 class="form__group">Kart eşleme</h3>`
        + ctx.tablo([{ k: 'ad', ad: 'Mal/Hizmet Adı', w: 220 }, { k: 'kart', ad: 'Stok/Muhasebe Kartı', w: 200, duzen: (l, i) => O.lkCell('dKart', i, l.kart, 'Kart kodu', { req: true }) }, { k: 'kartAd', ad: 'Kart Adı', w: 200, duzen: (l, i) => `<span data-kad="${i}">${esc(l.kartAd)}</span>` }, { k: 'qty', ad: 'Miktar', w: 90, t: 'num' }, { k: 'price', ad: 'Birim Fiyat', w: 110, t: 'para' }], lines, r.para),
      sec: (inp, o) => { if (inp.dataset.lk === 'dKart') { const l = lines[+inp.dataset.i]; l.kart = o ? o.v : ''; l.kartAd = o ? o.n : ''; $(`[data-kad="${inp.dataset.i}"]`).textContent = l.kartAd; } },
      dugme: [{ id: 'kaydet', ad: 'Eşlemeyi Kaydet', ikon: 'save' }, { id: 'fatura', ad: 'Faturayı Oluştur', ikon: 'check', cls: 'btn--primary' }],
      islem: {
        kaydet(p) { if ($('.is-invalid', p)) return toast('Listede olmayan değerleri düzeltin', 'error'); kaydet(p); ctx.kapat(); ctx.yenile(); toast(`${r.no} kaydedildi`, 'success'); },
        fatura(p) {
          topla(p); const bos = ['dHar', 'dCari'].map((i) => $('#' + i, p)).concat($$('[data-lk="dKart"]', p)).filter((el) => !el.value.trim() || el.classList.contains('is-invalid'));
          if (bos.length) { bos.forEach((el) => el.classList.add('is-invalid')); bos[0].focus(); return toast('Hareket, cari ve bütün kart kodlarını seçin', 'error'); }
          if (F.load().some((x) => x.no === r.no && x.cari === r.cari)) return toast(`${r.no} numaralı fatura zaten kayıtlı`, 'error');
          kaydet(p); const y = donustur(ctx, { ...r, lines }, r.hareket, r.cari); alinanYaz([r.id], { durum: 'Faturalandı', fatId: y.id });
          ctx.kapat(); ctx.yenile(); ctx.sonuc(`Alış faturası oluşturuldu · ${y.no}`, [`${E.cariAd(y.cari)} · ${money(h.top, y.para)}`], ['Faturayı aç', `index.html?id=${y.id}`]); toast('Alış faturası oluşturuldu', 'success');
        } } });
  }

  /* ---------- Alınan e-Fatura / Fatura Eşleme ---------- */
  X.tanim('efatura-esleme', () => ({
    baslik: 'Alınan e-Fatura/Fatura Eşleme', ikon: 'copy', aciklama: 'Alınan e-Faturaların kayıtlı fatura karşılıklarını ve tutar farklarını görün.', araIpucu: 'Fatura no, cari…',
    sekme: [{ id: '', ad: 'Tümü' }, { id: 'Eşleşmedi', ad: 'Eşleşmeyen', uyari: true }, { id: 'Eşleşti', ad: 'Eşleşen' }],
    alan: [ISY, TARIH(yilBasi, 'Fatura Tarihi'), { k: 'cari', ad: 'Cari', t: 'lk', ops: () => E.cariler() }, { k: 'oz1', ad: 'Özel Kod 1', t: 'lk', ops: E.OZEL }, { k: 'oz2', ad: 'Özel Kod 2', t: 'lk', ops: E.OZEL }, { k: 'redsiz', ad: 'Red edilenleri gösterme', t: 'sw' }],
    secim: true, dugme: [{ id: 'guncelle', ad: 'Özel kod ata', ikon: 'tag', cls: 'btn--primary', secim: true }],
    veri: (f, id) => { const fl = F.load(); return alinanlar().filter((r) => r.alindi && r.isyeri === f.isy && arada(r.tarih, f.tarih) && (!f.redsiz || r.onay !== 'Red')).map((r) => { const x = fl.find((y) => y.id === r.fatId), h = E.hesap(r), cari = x ? x.cari : r.cari || E.vknCari(r.vkn); return { ...r, eslesme: x ? 'Eşleşti' : 'Eşleşmedi', fatId: x ? x.id : 0, fatNo: x ? x.no : '', fatTarih: x ? x.tarih : '', cari, cariAd: cari ? E.cariAd(cari) : r.satici, eTop: h.top, fTop: x ? round2(F.total(x)) : '', fark: x ? round2(h.top - F.total(x)) : '' }; }).filter((r) => (!id || r.eslesme === id) && (!f.cari || r.cari === f.cari) && (!f.oz1 || r.oz1 === f.oz1) && (!f.oz2 || r.oz2 === f.oz2)).sort((a, b) => b.id - a.id); },
    kolon: [{ k: 'eslesme', ad: 'Eşleşme', w: 116, t: 'durum' }, { k: 'cariAd', ad: 'Cari Adı', w: 200 }, { k: 'no', ad: 'e-Fat. No', w: 178 }, { k: 'fatNo', ad: 'Kayıtlı Fat. No', w: 178, html: (r) => (r.fatId ? `<a class="ek-link" href="index.html?id=${r.fatId}">${esc(r.fatNo)}</a>` : '') }, { k: 'tarih', ad: 'e-Fat. Tarih', w: 106, t: 'tarih' }, { k: 'fatTarih', ad: 'Fat. Tarih', w: 106, t: 'tarih', gizli: true }, { k: 'eTop', ad: 'e-Fat. Tutarı', w: 120, t: 'para' }, { k: 'fTop', ad: 'Fatura Tutarı', w: 120, t: 'para' }, { k: 'fark', ad: 'Fark', w: 100, t: 'para' }, { k: 'oz1', ad: 'Özel Kod1', w: 90 }, { k: 'oz2', ad: 'Özel Kod2', w: 90 }, { k: 'senaryo', ad: 'Senaryo', w: 130, sec: true, gizli: true }, { k: 'vkn', ad: 'VKN/TCKN', w: 120, gizli: true }, { k: 'cari', ad: 'Cari Kodu', w: 100, gizli: true }],
    islem: { async guncelle(ctx) { const s = ctx.secili(), bos = [{ v: '', n: 'Değiştirme' }, ...E.OZEL], v = await ctx.sor({ baslik: `${s.length} kayda özel kod ata`, alan: [{ k: 'a', ad: 'Özel Kod 1', t: 'sec', ops: bos }, { k: 'b', ad: 'Özel Kod 2', t: 'sec', ops: bos }], onay: 'Kaydet', kontrol: (x) => (x.a || x.b ? '' : 'En az bir özel kod seçin') }); if (!v) return; alinanYaz(s.map((r) => r.id), { ...(v.a ? { oz1: v.a } : {}), ...(v.b ? { oz2: v.b } : {}) }); ctx.yenile(); toast(`${s.length} kayıt güncellendi`, 'success'); } },
  }));

  /* ---------- Gönderim Durum Sorgulama ---------- */
  const DSEKME = [{ id: 'bekle', ad: 'Yanıt bekleyen' }, { id: 'hata', ad: 'Hatalı', uyari: true }, { id: 'onay', ad: 'Onaylanan' }];
  const dUy = (r, id) => id === { Gönderildi: 'bekle', 'Onay Bekliyor': 'bekle', Hatalı: 'hata', Onaylandı: 'onay' }[r.eDurum];
  // Sorgulama yanıt bekleyenlerin hepsine birden yapılır; kayıt seçmek gerekmez
  function sorgula(ctx, sonra) { const l = ctx.d.veri(ctx.f, 'bekle', ctx); if (!l.length) return toast('Yanıt bekleyen belge yok'); l.forEach((r) => { E.durumYaz(r.tur, r.id, 'Onaylandı'); if (sonra) sonra(r); }); ctx.yenile(); ctx.sonuc(`${l.length} belge onaylandı`, l.map((r) => `${r.no} · ${r.cariAd}`)); }
  Object.assign(window.EORTAK, { DSEKME, dUy, sorgula });
  X.tanim('e-fatura-durum-sorgulama', () => ({
    baslik: 'Gönderim Durum Sorgulama', ikon: 'refresh', aciklama: 'Gönderilen faturaların GİB’deki son durumu.', araIpucu: 'Fatura no, cari, ETTN…', sekme: DSEKME, alan: [ISY, TARIH(), { k: 'sekil', ad: 'Belge şekli', t: 'sec', ops: [{ v: '', n: 'Tümü' }, 'e-Fatura', 'e-Arşiv'], on: true }], secim: true,
    dugme: [{ id: 'sorgula', ad: 'Durumları Sorgula', ikon: 'refresh', cls: 'btn--primary' }, { id: 'yeniden', ad: 'Yeni ETTN ile yeniden gönder', ikon: 'refresh', cls: 'btn--primary', secim: true, sekme: ['hata'] }], secilemez: (r) => (r.eDurum === 'Hatalı' ? '' : 'Yalnız hatalı faturalar yeniden gönderilir'), bos: (id) => ({ bekle: 'Yanıt bekleyen fatura yok', hata: 'Hatalı fatura yok' }[id]),
    veri: (f, id) => E.belgeler('fatura').filter((r) => r.isyeri === f.isy && dUy(r, id) && (!f.sekil || r.sekil === f.sekil) && arada(r.tarih, f.tarih)).sort((a, b) => b.id - a.id),
    kolonlar: (f, id) => DKOL.filter((c) => c.k !== 'hata' || id === 'hata'), kolon: DKOL, detay: { baslik: 'Kalemler', kolon: KALEM, veri: kalem },
    islem: { sorgula: (ctx) => sorgula(ctx), yeniden: (ctx) => gonder(ctx, ctx.secili(), 'fatura') },
  }));
  const DKOL = [{ k: 'eDurum', ad: 'GİB Durumu', w: 120, t: 'durum' }, { k: 'sekil', ad: 'Belge Şekli', w: 104, sec: true }, { k: 'tarih', ad: 'Belge Tarihi', w: 110, t: 'tarih' }, { k: 'no', ad: 'Fatura No', w: 170 }, { k: 'cariAd', ad: 'Hesap Adı', w: 200 }, { k: 'hata', ad: 'Hata', w: 270 }, { k: 'toplam', ad: 'Genel Toplam', w: 130, t: 'para' }, { k: 'gonderim', ad: 'Gönderim', w: 140, t: 'tarih' }, { k: 'cari', ad: 'Hesap Kodu', w: 100, gizli: true }, { k: 'hareket', ad: 'Hareket Kodu', w: 110, gizli: true }, { k: 'vade', ad: 'Vade Tarihi', w: 110, t: 'tarih', gizli: true }, { k: 'kaynak', ad: 'Kaynak', w: 100, sec: true, gizli: true }, { k: 'ettn', ad: 'ETTN', w: 310, gizli: true }];

  /* ---------- Toplu e-Belge Yazdır ---------- */
  X.tanim('toplu-ebelge-yazdir', () => ({
    baslik: 'Toplu e-Belge Yazdır', ikon: 'file', aciklama: 'Faturaları seçip tek seferde yazdırın. Reddedilen ve iptal edilen faturalar listelenmez.', araIpucu: 'Fatura no, cari…',
    sekme: [{ id: 'yok', ad: 'Yazdırılmamış' }, { id: 'var', ad: 'Yazdırılmış' }], alan: [ISY, TARIH(ayBasi, 'Fatura Tarihi'), { k: 'tip', ad: 'Fatura', t: 'sec', ops: ['Satış', 'Alış'], def: 'Satış', on: true }, { k: 'cari', ad: 'Cari', t: 'lk', ops: () => E.cariler() }, { k: 'no', ad: 'Fatura No aralığı', t: 'lk2', ops: () => F.load().map((r) => ({ v: r.no, n: `${E.cariAd(r.cari)} · ${fmtDate(r.tarih)}` })) }], secim: true, dugme: [{ id: 'yazdir', ad: 'Yazdır', ikon: 'file', cls: 'btn--primary', secim: true }],
    veri: (f, id) => F.load().filter((r) => r.durum !== 'İptal' && r.durum !== 'Taslak' && r.isyeri === f.isy && F.tipOf(r.hareket) === f.tip && (!f.cari || r.cari === f.cari) && arada(r.tarih, f.tarih) && arada(r.no, f.no)).map((r) => ({ ...r, cariAd: E.cariAd(r.cari), toplam: round2(F.total(r)), yazdir: E.meta('fatura', r.id).yazdir || '', sekil: E.mukellef(r.cari) ? 'e-Fatura' : 'e-Arşiv' })).filter((r) => !!r.yazdir === (id === 'var')).sort((a, b) => b.id - a.id),
    kolon: [{ k: 'tarih', ad: 'Fatura Tarihi', w: 110, t: 'tarih' }, { k: 'no', ad: 'Fatura No', w: 178 }, { k: 'cariAd', ad: 'Cari Adı', w: 220 }, { k: 'sekil', ad: 'Belge Şekli', w: 116, sec: true }, { k: 'durum', ad: 'Durum', w: 120, t: 'durum' }, { k: 'toplam', ad: 'Genel Toplam', w: 140, t: 'para', top: true }, { k: 'yazdir', ad: 'Son Yazdırma', w: 140, t: 'tarih' }], detay: { baslik: 'Kalemler', kolon: KALEM, veri: kalem },
    islem: { async yazdir(ctx) {
      const s = ctx.secili(), v = await ctx.sor({ baslik: `${s.length} fatura yazdırılsın mı?`, alan: [{ k: 'boy', ad: 'Sayfa boyutu', t: 'sec', ops: ['A4', 'A5'] }], onay: 'Yazdır' }); if (!v) return; const boy = v.boy;
      yazdirAlani(s.map((r) => { const net = round2(F.net(r)); return `<article class="ek-belge"><header><div><b>${esc(window.TANIM.firma().ad)}</b><span>${r.isyeri}</span></div><div><b>${r.sekil}</b><span>${esc(r.no)}</span><span>${fmtDate(r.tarih)}</span></div></header><p><b>Sayın</b> ${esc(r.cariAd)}<br>VKN: ${esc((E.CK[r.cari] || {}).vkn || '-')}<br>ETTN: ${E.ettn('fatura', r.id)}</p><table><thead><tr><th>Sıra</th><th>Mal/Hizmet</th><th>Miktar</th><th>Birim Fiyat</th><th>Tutar</th></tr></thead><tbody>${r.lines.map((l, i) => `<tr><td>${i + 1}</td><td>${esc(l.name)}</td><td>${fmt2.format(l.qty)} ${esc(l.unit)}</td><td>${money(l.price, r.para)}</td><td>${money((l.mal || l.qty * l.price), r.para)}</td></tr>`).join('')}</tbody></table><footer><div>Mal Tutar <b>${money(net, r.para)}</b></div><div>KDV <b>${money(r.toplam - net, r.para)}</b></div><div>Ödenecek Tutar <b>${money(r.toplam, r.para)}</b></div></footer></article>`; }).join(''), boy);
      s.forEach((r) => E.metaYaz('fatura', r.id, { yazdir: E.simdi() })); ctx.yenile(); toast(`${s.length} fatura yazdırmaya gönderildi`, 'success');
    } },
  }));
  // Yalnız yazdırmada görünen alan
  function yazdirAlani(html, boy = 'A4', marj = '12mm') {
    $$('.ek-yazdir, #ekSayfa').forEach((x) => x.remove());
    document.head.insertAdjacentHTML('beforeend', `<style id="ekSayfa">@page { size: ${boy}; margin: ${marj}; }</style>`);
    document.body.insertAdjacentHTML('beforeend', `<div class="ek-yazdir">${html}</div>`);
    const temizle = () => { $$('.ek-yazdir, #ekSayfa').forEach((x) => x.remove()); window.removeEventListener('afterprint', temizle); };
    window.addEventListener('afterprint', temizle); window.print();
  }
  window.EORTAK.yazdirAlani = yazdirAlani;

  /* ---------- e-Mükellef Güncelleme (e-Fatura ve e-İrsaliye) ---------- */
  const mukellefEkrani = (alan, ad) => () => ({
    baslik: 'e-Mükellef Güncelleme', ikon: 'users', aciklama: `Carilerin ${ad} mükellefiyetini GİB listesinden güncelleyin.`, sekme: [{ id: '', ad: 'Tümü' }, { id: 'Aktif', ad: 'Mükellef' }, { id: 'Pasif', ad: 'Mükellef değil' }],
    dugme: [{ id: 'guncelle', ad: 'GİB’den Güncelle', ikon: 'refresh', cls: 'btn--primary' }],
    veri: (f, id) => Object.entries(E.CK).filter(([, x]) => x.vkn).map(([k, x], i) => ({ id: i, cari: k, cariAd: E.cariAd(k), ...x, aktif: x[alan] ? 'Aktif' : 'Pasif' })).filter((r) => !id || r.aktif === id),
    kolon: [{ k: 'vkn', ad: 'VKN', w: 120 }, { k: 'tckn', ad: 'TCKN', w: 120, gizli: true }, { k: 'cari', ad: 'Cari Kodu', w: 110 }, { k: 'cariAd', ad: 'Cari Adı', w: 240 }, { k: 'aktif', ad: `${ad} Aktif/Pasif`, w: 150, t: 'durum' }, { k: 'tarih', ad: 'Mükellef Tarihi', w: 130, t: 'tarih' }, { k: 'il', ad: 'Şehir', w: 120, sec: true }, { k: 'ulke', ad: 'Ülke', w: 110, sec: true }, { k: 'son', ad: 'Son Güncelleme', w: 150, t: 'tarih' }],
    islem: { guncelle(ctx) {
      const yeni = []; Object.entries(E.CK).filter(([, x]) => x.vkn).forEach(([k, x]) => { const g = E.GIB.find((m) => m.vkn === x.vkn), var1 = !!g && (alan === 'ef' || !!g.ei); if (var1 && !x[alan]) yeni.push(k); E.cariYaz(k, { [alan]: var1, tarih: g ? g.tarih.slice(0, 10) : '', son: E.simdi() }); });
      ctx.yenile(); ctx.sonuc('Mükellef bilgileri güncellendi', yeni.length ? yeni.map((k) => `${E.cariAd(k)} artık ${ad} mükellefi`) : ['Mükellefiyet değişikliği yok']); toast('Mükellef bilgileri güncellendi', 'success');
    } },
  });
  X.tanim('e-fatura-mukellef', mukellefEkrani('ef', 'e-Fatura')); X.tanim('e-irsaliye-mukellef', mukellefEkrani('ei', 'e-İrsaliye'));

  X.tanim('gib-mukellef-listesi', () => ({
    baslik: 'GİB Mükellef Listesi', ikon: 'users', aciklama: 'GİB’e kayıtlı e-Belge mükellefleri (örnek liste).', araIpucu: 'VKN, unvan ya da posta kutusu ara', veri: () => E.GIB,
    kolon: [{ k: 'ad', ad: 'Mükellef Adı', w: 360 }, { k: 'vkn', ad: 'VKN/TCKN', w: 140 }, { k: 'kutu', ad: 'Posta Kutusu', w: 320 }, { k: 'tarih', ad: 'Mükellef Tarihi', w: 170, t: 'tarih' }],
  }));
  X.tanim('e-belge-loglari', () => ({
    baslik: 'e-Belge Logları', ikon: 'alert', aciklama: 'e-Belge gönderim ve sorgulamalarında oluşan hatalar.', araIpucu: 'Mesaj, belge no…', alan: [{ k: 'tip', ad: 'Belge tipi', t: 'sec', ops: [{ v: '', n: 'Tümü' }, 'e-Fatura', 'e-Arşiv', 'e-İrsaliye', 'e-Müstahsil'], on: true }, TARIH(sonAy, 'Tarih')], veri: (f) => E.loglar().filter((r) => (!f.tip || r.tip === f.tip) && arada(r.tarih.slice(0, 10), f.tarih)),
    kolon: [{ k: 'tarih', ad: 'Tarih', w: 150, t: 'tarih' }, { k: 'tip', ad: 'Belge Tipi', w: 120, sec: true }, { k: 'belge', ad: 'Belge No', w: 170 }, { k: 'mesaj', ad: 'Hata Mesajı', w: 360 }, { k: 'kod', ad: 'Hata Kodu', w: 120 }, { k: 'sql', ad: 'SQL', w: 220, gizli: true }, { k: 'id', ad: 'Id', w: 80, gizli: true }],
  }));

  /* ---------- GİB e-Arşiv Fatura Listesi ---------- */
  X.tanim('gib-earsiv-listesi', () => ({
    baslik: 'GİB e-Arşiv Fatura Listesi', ikon: 'cloud', aciklama: 'GİB’deki e-Arşiv faturalarını kayıtlarınızla karşılaştırın.', uyari: 'İptal durumları servisten alınamaz. İptal edilmiş faturalarınız olabilir; İVD sisteminden kontrol edin.', araIpucu: 'Belge no, unvan, VKN…',
    sekme: [{ id: 'gelen', ad: 'Gelen' }, { id: 'giden', ad: 'Giden' }], alan: [ISY, TARIH(ayBasi), { k: 'kayit', ad: 'Kayıt', t: 'sec', ops: [{ v: '', n: 'Tümü' }, 'Kayıtsız', 'Kayıtlı'], on: true }], dugme: [{ id: 'aktar', ad: 'Faturaya aktar', ikon: 'check', tek: true, uygun: (r) => r.tur === 'Gelen' && r.durum === 'Kayıtsız' }],
    veri: (f, id) => {
      const fl = F.load(), l = id === 'giden' ? E.belgeler('fatura').filter((r) => r.sekil === 'e-Arşiv' && ['Gönderildi', 'Onaylandı'].includes(r.eDurum)).map((r) => ({ id: r.id, isyeri: r.isyeri, no: r.no, tarih: r.tarih, vkn: r.vkn || '2222222222', unvan: r.cariAd, tur: 'Giden', durum: 'Kayıtlı', fatId: r.id, kTutar: r.toplam, tutar: r.toplam, para: r.para, ettn: r.ettn }))
        : [['GRS2026000000771', -3, '9990000018', 'Örnek Cevizli Tekstil A.Ş.', 1860], ['GRS2026000000902', -8, '9990000047', 'Örnek Beyazdağ Yapı Malzemeleri A.Ş.', 4320], ['GRS2026000000633', -14, '9990000009', 'Örnek Irmak Gıda San. Tic. Ltd. Şti.', 742.5]].map(([no, g, vkn, unvan, tutar], i) => { const x = fl.find((y) => y.no === no); return { id: 9001 + i, isyeri: 'ZDTEST', no, tarih: E.gun(g), vkn, unvan, tur: 'Gelen', durum: x ? 'Kayıtlı' : 'Kayıtsız', fatId: x ? x.id : 0, kTutar: x ? round2(F.total(x)) : '', tutar, para: 'TRY', ettn: E.ettn('earsiv', 9001 + i) }; });
      return l.filter((r) => r.isyeri === f.isy && arada(r.tarih, f.tarih) && (!f.kayit || r.durum === f.kayit));
    },
    kolon: [{ k: 'tarih', ad: 'Belge Tarihi', w: 110, t: 'tarih' }, { k: 'no', ad: 'Belge No', w: 178 }, { k: 'unvan', ad: 'Unvan', w: 290 }, { k: 'vkn', ad: 'VKN/TCKN', w: 120 }, { k: 'durum', ad: 'Kayıt Durumu', w: 120, t: 'durum' }, { k: 'tutar', ad: 'GİB Tutarı', w: 130, t: 'para', top: true }, { k: 'kTutar', ad: 'Kayıtlı Tutar', w: 130, t: 'para' }, { k: 'ettn', ad: 'ETTN', w: 310, gizli: true }], islem: { aktar },
  }));
  // Kayıtsız gelen e-Arşivi alış faturası yapar
  function aktar(ctx) {
    const r = ctx.cur;
    ctx.cekmece({ baslik: `Faturaya Aktar · ${r.no}`, alt: `${r.unvan} · ${money(r.tutar, r.para)}`, ops: { aHar: () => Object.entries(F.HAREKET).filter(([k]) => F.tipOf(k) === 'Alış').map(([v, n]) => ({ v, n })), aCari: () => E.cariler('320'), aKart: () => E.MUH },
      html: `<div class="form form--drawer"><label class="form__label is-required" for="aHar">Hareket Kodu</label><div class="form__fields">${ctx.lkBox('aHar', 'Hareket Kodu', true, 'FTA-201')}${ctx.oku('aHar', 'Hareket adı', true)}</div><label class="form__label is-required" for="aCari">Cari Kodu</label><div class="form__fields">${ctx.lkBox('aCari', 'Cari Kodu', true)}${ctx.oku('aCari', 'Cari adı', true)}</div><label class="form__label is-required" for="aKart">Muhasebe Kartı</label><div class="form__fields">${ctx.lkBox('aKart', 'Muhasebe Kartı', true)}${ctx.oku('aKart', 'Kart adı', true)}</div></div>`,
      dugme: [{ id: 'olustur', ad: 'Faturayı Oluştur', ikon: 'check', cls: 'btn--primary' }],
      islem: { olustur(p) {
        const c = $('#aCari', p), k = $('#aKart', p), hr = $('#aHar', p), bos = [hr, c, k].filter((el) => !el.value.trim() || el.classList.contains('is-invalid'));
        if (bos.length) { bos.forEach((el) => el.classList.add('is-invalid')); bos[0].focus(); return toast('Hareket, cari ve muhasebe kartını seçin', 'error'); }
        const m = E.MUH.find((x) => x.v === k.value.trim());
        const y = F.add({ isyeri: r.isyeri, hareket: hr.value.trim(), tip: 'Alış', cari: c.value.trim(), tarih: r.tarih, vade: r.tarih, no: r.no, para: r.para, kur: 1, kaynak: 'e-Arşiv', irs: '', durum: 'Onaylandı', total: r.tutar, lines: [{ code: m.v, name: m.n, unit: 'Adet', depot: '', qty: 1, price: round2(r.tutar / (1 + F.KDV)), muh: true }] });
        ctx.kapat(); ctx.yenile(); ctx.sonuc(`Alış faturası oluşturuldu · ${y.no}`, [], ['Faturayı aç', `index.html?id=${y.id}`]); toast('Alış faturası oluşturuldu', 'success');
      } } });
  }
})();
