/* =========================================================
   girus · e-İrsaliye ve e-Müstahsil ekranları (motor: js/ekran.js)
   ========================================================= */
(() => {
  const O = window.ORTAK, E = window.EBELGE, I = window.IRSALIYE, X = window.EKRAN;
  const { ISY, TARIH, arada, sonAy, KALEM, kalem, gonder, sorgula, DSEKME, dUy } = window.EORTAK;
  const { $, $$, esc, toast, today, nowTime, fmt2, fmtDate, round2, parseNum } = O;
  const eksik = (r) => !r.plaka && !r.nakliyeci;
  const IK = [{ k: 'eDurum', ad: 'e-Belge Durum', w: 124, t: 'durum' }, { k: 'isyeri', ad: 'İşyeri Kodu', w: 100, gizli: true }, { k: 'tipi', ad: 'e-İrsaliye Tipi', w: 110, get: () => 'Sevk', gizli: true }, { k: 'no', ad: 'Belge No', w: 178 }, { k: 'tarih', ad: 'Belge Tarihi', w: 110, t: 'tarih' }, { k: 'saat', ad: 'Düzenleme Zamanı', w: 130, gizli: true }, { k: 'sevkTarih', ad: 'Fiili Sevk Tarihi', w: 120, t: 'tarih' }, { k: 'sevkSaat', ad: 'Fiili Sevk Saati', w: 130, gizli: true }, { k: 'hareketAd', ad: 'Hareket Tipi', w: 180, sec: true }, { k: 'cari', ad: 'S. Cari Kodu', w: 100, gizli: true }, { k: 'cariAd', ad: 'Cari Adı', w: 200 }, { k: 'toplam', ad: 'Genel Toplam', w: 130, t: 'para', top: true }];
  const ARAC = [{ k: 'plaka', ad: 'Araç Plakası', w: 110 }, { k: 'soforAd', ad: 'Şoför', w: 130, get: (r) => `${r.sofor} ${r.soforSoyad}`.trim() }, { k: 'soforTc', ad: 'Şoför TCKN', w: 120, gizli: true }, { k: 'soforTel', ad: 'Şoför GSM No', w: 130, gizli: true }, { k: 'dorse', ad: 'Dorse Plaka No', w: 120, gizli: true }];
  const HATA = { k: 'hata', ad: 'Hata', w: 280 };

  const irs = (f, uy) => E.belgeler('irsaliye').filter((r) => r.isyeri === f.isy && r.eDurum !== 'İptal' && arada(r.tarih, f.tarih) && uy(r)).sort((a, b) => b.id - a.id);
  const SEVK = { id: 'duzelt', ad: 'Sevk bilgileri', ikon: 'truck', tek: true, uygun: (r) => ['Hazır', 'Hatalı'].includes(r.eDurum) };

  X.tanim('e-irsaliye-gonderim', () => ({
    baslik: 'e-İrsaliye Gönderim', ikon: 'truck', aciklama: 'Hazır irsaliyeleri GİB’e gönderin; araç ya da nakliyeci bilgisi eksik olanları buradan tamamlayın.', araIpucu: 'İrsaliye no, cari, plaka…',
    sekme: [{ id: 'hazir', ad: 'Gönderime hazır' }, { id: 'eksik', ad: 'Bilgisi eksik', uyari: true }, { id: 'hata', ad: 'Hatalı', uyari: true }], alan: [ISY, TARIH()], secim: true, secilemez: (r) => (eksik(r) ? 'Önce araç plakası ya da nakliyeci girin' : ''), bos: (id) => ({ hazir: 'Gönderilecek irsaliye yok', eksik: 'Bilgisi eksik irsaliye yok', hata: 'Hatalı irsaliye yok' }[id]),
    dugme: [SEVK, { id: 'gonder', ad: 'Gönder', ikon: 'upload', cls: 'btn--primary', secim: true, sekme: ['hazir'] }, { id: 'yeniden', ad: 'Yeni ETTN ile yeniden gönder', ikon: 'refresh', cls: 'btn--primary', secim: true, sekme: ['hata'] }],
    veri: (f, id) => irs(f, (r) => (id === 'hata' ? r.eDurum === 'Hatalı' : r.eDurum === 'Hazır' && eksik(r) === (id === 'eksik'))), kolonlar: (f, id) => GKOL.filter((c) => c.k !== 'hata' || id === 'hata').filter((c) => c.k !== 'eDurum'), kolon: GKOL, detay: { baslik: 'Kalemler', kolon: KALEM, veri: kalem },
    islem: { duzelt, gonder: (ctx) => gonder(ctx, ctx.secili(), 'e-İrsaliye', ['Durumlarını gör', 'e-irsaliye-durum-sorgulama.html']), yeniden: (ctx) => gonder(ctx, ctx.secili(), 'e-İrsaliye', ['Durumlarını gör', 'e-irsaliye-durum-sorgulama.html']) },
  }));
  const GKOL = [...IK, ...ARAC, { k: 'nakliyeci', ad: 'Nakliyeci', w: 130, gizli: true }, HATA];

  X.tanim('e-irsaliye-durum-sorgulama', () => ({
    baslik: 'e-İrsaliye Gönderim Durum Sorgulama', ikon: 'refresh', aciklama: 'Gönderilen irsaliyelerin son durumu; onaylananların yanıtı Gelen Yanıt Listesi’ne düşer.', araIpucu: 'İrsaliye no, cari, ETTN…', sekme: DSEKME, alan: [ISY, TARIH(), { k: 'sekiz', ad: 'Yalnız yasal süre (8 gün) içindekiler', t: 'sw' }], secim: true, secilemez: (r) => (r.eDurum !== 'Hatalı' ? 'Yalnız hatalı irsaliyeler yeniden gönderilir' : eksik(r) ? 'Önce araç plakası ya da nakliyeci girin' : ''), bos: (id) => ({ bekle: 'Yanıt bekleyen irsaliye yok', hata: 'Hatalı irsaliye yok' }[id]),
    dugme: [{ id: 'sorgula', ad: 'Durumları Sorgula', ikon: 'refresh', cls: 'btn--primary' }, SEVK, { id: 'yeniden', ad: 'Yeni ETTN ile yeniden gönder', ikon: 'refresh', cls: 'btn--primary', secim: true, sekme: ['hata'] }],
    veri: (f, id) => irs(f, (r) => dUy(r, id) && (!f.sekiz || r.eDurum !== 'Onay Bekliyor' || (r.gonderim || r.tarih).slice(0, 10) >= E.gun(-8))), kolonlar: (f, id) => SKOL.filter((c) => c.k !== 'hata' || id === 'hata'), kolon: SKOL, detay: { baslik: 'Kalemler', kolon: KALEM, veri: kalem },
    islem: { duzelt, sorgula: (ctx) => sorgula(ctx, (r) => E.yanitEkle(r)), yeniden: (ctx) => gonder(ctx, ctx.secili(), 'e-İrsaliye') },
  }));
  const SKOL = [...IK, HATA, { k: 'gonderim', ad: 'Gönderim', w: 140, t: 'tarih' }, { k: 'durum', ad: 'Fatura Durumu', w: 120, t: 'durum' }, { k: 'ettn', ad: 'ETTN', w: 310, gizli: true }];

  /* ---------- Gelen e-İrsaliyeler ---------- */
  const gelenler = () => E.gelenIrs.load().map((r) => ({ ...r, ettn: E.ettn('gelenirs', r.id) }));
  function gelenYaz(id, deg) { const l = E.gelenIrs.load(); Object.assign(l.find((r) => r.id === id), deg); E.gelenIrs.save(l); }
  const satir = (r) => r.lines.map((l, i) => ({ ...l, sira: i + 1 }));
  const AS = [{ k: 'sira', ad: 'Sıra', w: 64 }, { k: 'ad', ad: 'Mal', w: 200 }, { k: 'kart', ad: 'Kart Kodu', w: 140 }, { k: 'birim', ad: 'Birim', w: 70 }, { k: 'qty', ad: 'Teslim Edilmiş', w: 120, t: 'num' }, { k: 'kabul', ad: 'Teslim Alınan', w: 120, t: 'num' }, { k: 'red', ad: 'Red Edilen', w: 100, t: 'num' }, { k: 'neden', ad: 'Red Nedeni', w: 160 }];
  X.tanim('e-irsaliye-alim', () => {
    let yeni = [];
    return {
      baslik: 'e-İrsaliye Alım', ikon: 'download', aciklama: 'Entegratöre gelen e-İrsaliyeleri alın.', araIpucu: 'İrsaliye no, sevk eden, ETTN…', alan: [ISY, TARIH(sonAy, 'İrsaliye Tarihi')], dugme: [{ id: 'al', ad: 'Yeni İrsaliyeleri Al', ikon: 'download', cls: 'btn--primary' }],
      veri: (f) => gelenler().filter((r) => r.alindi && r.isyeri === f.isy && arada(r.tarih, f.tarih)).sort((a, b) => b.id - a.id).map((r) => ({ ...r, portal: yeni.includes(r.id) ? 'Yeni' : 'Alındı' })),
      kolon: [{ k: 'portal', ad: 'Durum', w: 100, t: 'durum' }, { k: 'no', ad: 'İrsaliye No', w: 178 }, { k: 'satici', ad: 'Sevk Eden', w: 240 }, { k: 'tarih', ad: 'İrsaliye Tarihi', w: 120, t: 'tarih' }, { k: 'sevk', ad: 'Fiili Sevk Tarihi', w: 130, t: 'tarih' }, { k: 'geldi', ad: 'Entegratöre Geliş', w: 150, t: 'tarih' }, { k: 'vkn', ad: 'Sevk Eden VKN', w: 130 }, { k: 'ettn', ad: 'ETTN', w: 310, gizli: true }], detay: { baslik: 'Kalemler', kolon: AS, veri: satir },
      islem: { al(ctx) { const y = E.gelenIrs.load().filter((r) => !r.alindi && r.isyeri === ctx.f.isy); yeni = y.map((r) => r.id); y.forEach((r) => gelenYaz(r.id, { alindi: true })); ctx.yenile(); if (y.length) ctx.sonuc(`${y.length} yeni irsaliye alındı`, y.map((r) => `${r.no} · ${r.satici}`), ['Yanıt ver', 'alinan-irsaliyeler.html']); else toast('Yeni irsaliye yok'); } },
    };
  });
  X.tanim('alinan-irsaliyeler', () => ({
    baslik: 'Alınan İrsaliyeler', ikon: 'file', aciklama: 'Gelen irsaliyelere teslim yanıtı verin, ardından alış irsaliyesine dönüştürün.', araIpucu: 'İrsaliye no, sevk eden…', alan: [ISY, TARIH()],
    sekme: [{ id: 'yanit', ad: 'Yanıt bekleyen', uyari: true }, { id: 'yap', ad: 'Dönüştürülecek' }, { id: 'bitti', ad: 'Tamamlanan' }], bos: (id) => ({ yanit: 'Yanıt bekleyen irsaliye yok', yap: 'Dönüştürülecek irsaliye yok' }[id]),
    dugme: [{ id: 'yanit', ad: 'Yanıt ver', ikon: 'message', tek: true, uygun: (r) => r.onay === 'Bekliyor' }, { id: 'donustur', ad: 'Dönüştür', ikon: 'check', tek: true, uygun: (r) => r.onay !== 'Bekliyor' && r.onay !== 'Red' && r.durum !== 'İşlendi' }],
    veri: (f, id) => gelenler().filter((r) => r.alindi && r.isyeri === f.isy && arada(r.tarih, f.tarih) && id === (r.onay === 'Bekliyor' ? 'yanit' : r.durum === 'İşlendi' || r.onay === 'Red' ? 'bitti' : 'yap')).sort((a, b) => b.id - a.id),
    kolon: [{ k: 'tarih', ad: 'İrsaliye Tarihi', w: 120, t: 'tarih' }, { k: 'no', ad: 'İrsaliye No', w: 178 }, { k: 'satici', ad: 'Sevk Eden', w: 230 }, { k: 'say', ad: 'Kalem', w: 80, t: 'adet', get: (r) => r.lines.length }, { k: 'onay', ad: 'Yanıt', w: 120, t: 'durum' }, { k: 'mesaj', ad: 'Yanıt Açıklaması', w: 220 }, { k: 'hareket', ad: 'Hareket Kodu', w: 110, gizli: true }, { k: 'cari', ad: 'Cari Kodu', w: 100, gizli: true }],
    detay: { baslik: 'Kalemler', kolon: AS, veri: satir }, islem: { yanit: (ctx) => yanitla(ctx), donustur: (ctx) => yanitla(ctx) },
  }));
  function yanitla(ctx) {
    const r = ctx.cur; if (!r) return;
    const verildi = r.onay !== 'Bekliyor', lines = r.lines.map((l) => ({ ...l })), cari = r.cari || E.vknCari(r.vkn);
    const say = (f) => ({ duzen: (l, i) => `<input class="input num" data-${f}="${i}" value="${fmt2.format(l[f])}" inputmode="decimal" autocomplete="off" aria-label="${f === 'red' ? 'Red edilen' : 'Teslim alınan'} miktar"${verildi || f === 'kabul' ? ' readonly tabindex="-1"' : ''}>` });
    function oku(p) {
      let hata = null;
      $$('[data-red]', p).forEach((el) => { const l = lines[+el.dataset.red], n = parseNum(el.value); if (Number.isNaN(n) || n < 0 || n > l.qty) { el.classList.add('is-invalid'); hata = hata || [el, `Red miktarı 0 ile ${fmt2.format(l.qty)} arasında olmalı`]; } else { l.red = n; l.kabul = round2(l.qty - n); } });
      $$('[data-neden]', p).forEach((el) => { const l = lines[+el.dataset.neden]; l.neden = el.value.trim(); if (l.red > 0 && !l.neden) { el.classList.add('is-invalid'); hata = hata || [el, 'Red edilen kalem için neden yazın']; } });
      if (hata) { hata[0].focus(); toast(hata[1], 'error'); } return !hata;
    }
    ctx.cekmece({ baslik: `${verildi ? 'Alış irsaliyesine dönüştür' : 'Teslim yanıtı ver'} · ${r.no}`, alt: `${r.satici} · ${fmtDate(r.tarih)}${verildi ? ` · yanıt: ${r.onay}` : ''}`, genis: true,
      ops: { iCari: () => E.cariler('320'), iKart: () => [...E.STOK, ...E.MUH] },
      html: `<div class="form form--drawer"><label class="form__label is-required" for="iCari">Cari Kodu</label><div class="form__fields">${ctx.lkBox('iCari', 'Cari Kodu', true, cari)}${ctx.oku('iCari', 'Cari adı', true)}</div><label class="form__label" for="iMesaj">Yanıt Açıklaması</label><div class="form__fields form__fields--1"><input class="input" id="iMesaj" value="${esc(r.mesaj)}" maxlength="200" autocomplete="off"${verildi ? ' readonly' : ''}></div></div><h3 class="form__group">${verildi ? 'Kart eşleme' : 'Teslim alınan miktarlar'}</h3>`
        + ctx.tablo([{ k: 'ad', ad: 'Mal', w: 190 }, ...(verildi ? [{ k: 'kart', ad: 'Stok/Muhasebe Kartı', w: 180, duzen: (l, i) => O.lkCell('iKart', i, l.kart, 'Kart kodu', { req: true }) }] : []), { k: 'qty', ad: 'Teslim Edilmiş', w: 110, t: 'num' }, { k: 'kabul', ad: 'Teslim Alınan', w: 110, ...say('kabul') }, { k: 'red', ad: 'Red Edilen', w: 100, ...say('red') }, { k: 'neden', ad: 'Red Nedeni', w: 180, duzen: (l, i) => `<input class="input" data-neden="${i}" value="${esc(l.neden)}" maxlength="100" autocomplete="off" aria-label="Red nedeni"${verildi ? ' readonly' : ''}>` }], lines, r.para),
      sec: (inp, o) => { if (inp.dataset.lk === 'iKart') { const l = lines[+inp.dataset.i]; l.kart = o ? o.v : ''; l.kartAd = o ? o.n : ''; } },
      acildi: (p) => p.addEventListener('input', (e) => { const i = e.target.dataset.red; if (i === undefined) return; const n = parseNum(e.target.value), l = lines[+i]; $(`[data-kabul="${i}"]`, p).value = Number.isNaN(n) ? '' : fmt2.format(Math.max(0, l.qty - n)); }),
      dugme: [verildi ? { id: 'irsaliye', ad: 'İrsaliyeyi Oluştur', ikon: 'check', cls: 'btn--primary' } : { id: 'yanit', ad: 'Yanıtı Gönder', ikon: 'message', cls: 'btn--primary' }],
      islem: {
        yanit(p) {
          if (!oku(p)) return; const red = lines.reduce((s, l) => s + l.red, 0), hepsi = lines.every((l) => l.red === l.qty), d = !red ? 'Kabul' : hepsi ? 'Red' : 'Kısmi Kabul';
          gelenYaz(r.id, { lines, onay: d, cari: $('#iCari', p).value.trim(), mesaj: $('#iMesaj', p).value.trim() }); ctx.kapat(); ctx.yenile(); toast(`${r.no} · yanıt gönderildi: ${d}`, 'success');
        },
        irsaliye(p) {
          const c = $('#iCari', p), bos = [c, ...$$('[data-lk="iKart"]', p)].filter((el) => !el.value.trim() || el.classList.contains('is-invalid'));
          if (bos.length) { bos.forEach((el) => el.classList.add('is-invalid')); bos[0].focus(); return toast('Cari ve bütün kart kodlarını seçin', 'error'); }
          const l = I.load(); if (l.some((x) => x.no === r.no && x.cari === c.value.trim())) return toast(`${r.no} numaralı irsaliye zaten kayıtlı`, 'error');
          const y = { id: l.reduce((m, x) => Math.max(m, x.id), 0) + 1, isyeri: r.isyeri, hareket: 'IRS-201', cari: c.value.trim(), tarih: r.tarih, saat: nowTime(), no: r.no, para: r.para, kur: r.kur, km: '', durum: 'İrsaliye', lines: lines.filter((x) => x.kabul > 0).map((x) => ({ code: x.kart, name: x.kartAd, unit: x.birim, depot: E.STOK.some((k) => k.v === x.kart) ? 'DP001' : '', qty: x.kabul, price: x.price })) };
          l.push(y); I.save(l); gelenYaz(r.id, { lines, durum: 'İşlendi', cari: y.cari, hareket: 'IRS-201', irsId: y.id });
          ctx.kapat(); ctx.yenile(); ctx.sonuc(`Alış irsaliyesi oluşturuldu · ${y.no}`, [`${E.cariAd(y.cari)} · ${y.lines.length} kalem`], ['İrsaliye listesi', `irsaliye.html?sec=${y.id}`]); toast('Alış irsaliyesi oluşturuldu', 'success');
        } } });
  }

  /* ---------- Gelen Yanıt Listesi ---------- */
  X.tanim('gelen-yanit-listesi', () => ({
    baslik: 'Gelen Yanıt Listesi', ikon: 'message', aciklama: 'Gönderdiğiniz e-İrsaliyelere alıcıların verdiği yanıtlar.', araIpucu: 'İrsaliye no, cari…', alan: [TARIH(sonAy, 'Yanıt Tarihi')], sekme: [{ id: '', ad: 'Tümü' }, { id: 'Kabul', ad: 'Kabul' }, { id: 'Kısmi Kabul', ad: 'Kısmi kabul', uyari: true }], veri: (f, id) => E.yanitlar().filter((r) => (!id || r.durum === id) && arada(r.tarih, f.tarih)),
    kolon: [{ k: 'durum', ad: 'e-İrsaliye Durumu', w: 140, t: 'durum' }, { k: 'no', ad: 'İrsaliye No', w: 178 }, { k: 'cariAd', ad: 'Yanıtlayan', w: 200, get: (r) => E.cariAd(r.cari) }, { k: 'tarih', ad: 'Yanıt Tarihi', w: 120, t: 'tarih' }, { k: 'saat', ad: 'Yanıt Saati', w: 100 }, { k: 'aciklama', ad: 'Belge Açıklama', w: 200 }, { k: 'say', ad: 'Satır Sayısı', w: 100, get: (r) => r.lines.length }, { k: 'isyeri', ad: 'İşyeri Kodu', w: 100, gizli: true }, { k: 'ettn', ad: 'ETTN', w: 310, gizli: true }],
    detay: { baslik: 'Yanıt Satırları', veri: (r) => r.lines, kolon: [{ k: 'sira', ad: 'Satır No', w: 80 }, { k: 'ad', ad: 'Mal', w: 300 }, { k: 'qty', ad: 'Teslim Edilmiş Miktar', w: 160, t: 'num' }, { k: 'alinan', ad: 'Teslim Alınan Miktar', w: 160, t: 'num' }, { k: 'fazla', ad: 'Fazla Miktar', w: 110, t: 'num' }, { k: 'red', ad: 'Red Edilen', w: 110, t: 'num' }, { k: 'neden', ad: 'Red Nedeni', w: 160 }, { k: 'kod', ad: 'Red Kodu', w: 100 }] },
  }));

  /* ---------- e-İrsaliye Düzeltme ---------- */
  X.tanim('e-irsaliye-duzeltme', () => ({
    baslik: 'e-İrsaliye Düzeltme', ikon: 'file', aciklama: 'Gönderilmemiş irsaliyelerin sevk, araç ve şoför bilgilerini tamamlayın.', araIpucu: 'İrsaliye no, cari, plaka…', alan: [ISY, TARIH()], sekme: [{ id: 'eksik', ad: 'Bilgisi eksik', uyari: true }, { id: 'duz', ad: 'Düzeltilebilir' }, { id: 'bitti', ad: 'Gönderilmiş' }], dugme: [SEVK], bos: (id) => (id === 'eksik' ? 'Bilgisi eksik irsaliye yok' : 'İrsaliye yok'),
    veri: (f, id) => irs(f, (r) => { const a = ['Hazır', 'Hatalı'].includes(r.eDurum); return id === 'bitti' ? !a : a && eksik(r) === (id === 'eksik'); }),
    kolon: [{ k: 'eDurum', ad: 'e-Belge Durum', w: 124, t: 'durum' }, { k: 'no', ad: 'İrsaliye No', w: 170 }, { k: 'cariAd', ad: 'Cari Adı', w: 200 }, { k: 'tarih', ad: 'Belge Tarihi', w: 110, t: 'tarih' }, { k: 'sevkTarih', ad: 'Fiili Sevk Tarihi', w: 130, t: 'tarih' }, { k: 'sevkIl', ad: 'Sevk İli', w: 100 }, { k: 'nakliyeci', ad: 'Nakliyeci', w: 120 }, ...ARAC, { k: 'sevkIlce', ad: 'Sevk İlçesi', w: 110, gizli: true }], islem: { duzelt },
  }));
  const DZ = [['sevkTarih', 'Fiili Sevk Tarihi', 'date', 1], ['sevkSaat', 'Sevk Zamanı', 'time'], ['sevkIl', 'Sevk İl Adı', 'text', 1], ['sevkIlce', 'Sevk İlçe Adı', 'text', 1], ['nakliyeci', 'Nakliyeci', 'text'], ['plaka', 'Araç Plaka', 'text'], ['dorse', 'Dorse Plaka No', 'text'], ['soforTc', 'Şoför TCKN', 'text'], ['sofor', 'Şoför Adı', 'text'], ['soforSoyad', 'Şoför Soyadı', 'text'], ['soforTel', 'Cep No', 'tel']];
  function duzelt(ctx) {
    const r = ctx.cur; if (!r) return;
    ctx.cekmece({ baslik: `Sevk bilgileri · ${r.no}`, alt: `${r.cariAd} · ${fmtDate(r.tarih)}${r.hata ? ' · ' + r.hata : ''}`,
      html: `<div class="form form--drawer">${DZ.map(([k, ad, t, z]) => `<label class="form__label${z ? ' is-required' : ''}" for="z_${k}">${ad}</label><div class="form__fields form__fields--1"><input class="input" id="z_${k}" type="${t}" value="${esc(r[k])}" autocomplete="off" maxlength="60"></div>`).join('')}</div><p class="ek-not">Araç plakası ya da nakliyeciden en az biri girilmelidir.</p>`,
      dugme: [{ id: 'kaydet', ad: 'Kaydet', ikon: 'save', cls: 'btn--primary' }],
      islem: { kaydet(p) {
        const v = Object.fromEntries(DZ.map(([k]) => [k, $('#z_' + k, p).value.trim()])), hata = (k, m) => { const el = $('#z_' + k, p); el.classList.add('is-invalid'); el.focus(); toast(m, 'error'); };
        const bos = DZ.find(([k, , , z]) => z && !v[k]); if (bos) return hata(bos[0], `${bos[1]} boş olamaz`);
        if (v.sevkTarih < r.tarih) return hata('sevkTarih', 'Sevk tarihi irsaliye tarihinden önce olamaz');
        if (!v.plaka && !v.nakliyeci) return hata('plaka', 'Araç plakası ya da nakliyeci girin');
        if (v.plaka) { v.plaka = v.plaka.toLocaleUpperCase('tr-TR').replace(/\s+/g, ' '); if (!/^\d{2} ?[A-ZÇĞİÖŞÜ]{1,3} ?\d{2,5}$/.test(v.plaka)) return hata('plaka', 'Plaka biçimi geçersiz, örnek: 34 ABC 123'); if (!v.sofor || !v.soforSoyad) return hata(v.sofor ? 'soforSoyad' : 'sofor', 'Kendi aracınızla sevkte şoför adı ve soyadı gerekir'); }
        if (v.soforTc && !/^[1-9]\d{10}$/.test(v.soforTc)) return hata('soforTc', 'Şoför TCKN 11 haneli olmalı');
        E.metaYaz('irsaliye', r.id, v); ctx.kapat(); ctx.yenile(); toast(`${r.no} güncellendi`, 'success');
      } } });
  }

  /* ---------- İrsaliye Miktar Değiştirme ---------- */
  // Kalemler listelenir; satır açılınca bütün değişiklikler tek formda kaydedilir
  X.tanim('irsaliye-miktar-degistirme', () => ({
    baslik: 'İrsaliye Miktar Değiştirme', ikon: 'calc', aciklama: 'Faturalanmamış ve gönderilmemiş irsaliye kalemlerinin miktar, fiyat, tarih, hareket ve cari bilgilerini değiştirin.', araIpucu: 'İrsaliye no, stok, cari…',
    sekme: [{ id: 'Satış', ad: 'Satış' }, { id: 'Alış', ad: 'Alış' }], alan: [ISY, TARIH(), { k: 'cari', ad: 'Cari', t: 'lk', ops: () => E.cariler() }, { k: 'stok', ad: 'Stok', t: 'lk', ops: () => E.STOK.concat([]) }], dugme: [{ id: 'degistir', ad: 'Değiştir', ikon: 'duzelt', tek: true }], ac: (r, ctx) => degistir(ctx),
    veri: (f, id) => I.load().filter((r) => r.durum === 'İrsaliye' && r.isyeri === f.isy && E.yon(r.hareket) === id && (!f.cari || r.cari === f.cari) && arada(r.tarih, f.tarih) && (id === 'Alış' || ['Hazır', 'Hatalı'].includes(E.durum('irsaliye', r)))).flatMap((r) => r.lines.map((l, i) => ({ ...l, id: r.id, _k: i, no: r.no, tarih: r.tarih, cari: r.cari, cariAd: E.cariAd(r.cari), hareket: r.hareket, hareketAd: I.HAREKET[r.hareket], para: r.para, tutar: round2(l.qty * l.price) }))).filter((r) => !f.stok || r.code === f.stok).sort((a, b) => b.id - a.id || a._k - b._k),
    kolon: [{ k: 'tarih', ad: 'Belge Tarihi', w: 110, t: 'tarih' }, { k: 'no', ad: 'İrsaliye No', w: 170 }, { k: 'cariAd', ad: 'Cari', w: 180 }, { k: 'name', ad: 'Stok', w: 250 }, { k: 'qty', ad: 'Miktar', w: 90, t: 'num' }, { k: 'unit', ad: 'Birim', w: 70 }, { k: 'price', ad: 'Birim Fiyat', w: 110, t: 'para' }, { k: 'tutar', ad: 'Tutar', w: 120, t: 'para' }, { k: 'hareketAd', ad: 'Hareket', w: 160, gizli: true }, { k: 'depot', ad: 'Depo', w: 80, gizli: true }], islem: { degistir },
  }));
  function degistir(ctx) {
    const r = ctx.cur, sat = E.yon(r.hareket) === 'Satış', satr = (id, ad, x) => `<label class="form__label is-required" for="${id}">${ad}</label><div class="form__fields${x.includes('data-lk') ? '' : ' form__fields--1'}">${x}</div>`;
    ctx.cekmece({ baslik: r.name, alt: `${r.no} · ${r.cariAd}`, ops: { yHar: () => Object.entries(I.HAREKET).filter(([k]) => (E.yon(k) === 'Satış') === sat).map(([v, n]) => ({ v, n })), yCari: () => E.cariler(sat ? '120' : '320') },
      html: `<h3 class="form__group">Bu kalem</h3><div class="form form--drawer">${satr('yMik', `Miktar (${esc(r.unit)})`, `<input class="input num" id="yMik" value="${fmt2.format(r.qty)}" inputmode="decimal" autocomplete="off">`)}${satr('yFiy', 'Birim Fiyat', `<input class="input num" id="yFiy" value="${fmt2.format(r.price)}" inputmode="decimal" autocomplete="off">`)}</div><h3 class="form__group">İrsaliyenin tamamı</h3><div class="form form--drawer">${satr('yTar', 'Belge Tarihi', `<input class="input" type="date" id="yTar" value="${r.tarih}">`)}${satr('yHar', 'Hareket Kodu', ctx.lkBox('yHar', 'Hareket Kodu', true, r.hareket) + ctx.oku('yHar', 'Hareket adı', true))}${satr('yCari', 'Cari Kodu', ctx.lkBox('yCari', 'Cari Kodu', true, r.cari) + ctx.oku('yCari', 'Cari adı', true))}</div>`,
      dugme: [{ id: 'kaydet', ad: 'Kaydet', ikon: 'save', cls: 'btn--primary' }],
      islem: { kaydet(p) {
        const v = (id) => $('#' + id, p).value.trim(), hata = (id, m) => { const el = $('#' + id, p); el.classList.add('is-invalid'); el.focus(); toast(m, 'error'); }, q = parseNum(v('yMik')), pr = parseNum(v('yFiy')), t = v('yTar');
        if (!(q > 0)) return hata('yMik', 'Miktar sıfırdan büyük olmalı'); if (!(pr > 0)) return hata('yFiy', 'Birim fiyat sıfırdan büyük olmalı'); if (!t || t > today()) return hata('yTar', t ? 'Belge tarihi bugünden sonra olamaz' : 'Belge tarihini girin');
        const kotu = ['yHar', 'yCari'].find((id) => !v(id) || $('#' + id, p).classList.contains('is-invalid')); if (kotu) return hata(kotu, 'Listeden bir değer seçin');
        const l = I.load(), x = l.find((y) => y.id === r.id), n = []; const yaz = (o, k, y, ad) => { if (o[k] !== y) { o[k] = y; n.push(ad); } };
        yaz(x.lines[r._k], 'qty', q, 'miktar'); if (fmt2.format(r.price) !== v('yFiy')) yaz(x.lines[r._k], 'price', pr, 'birim fiyat'); yaz(x, 'tarih', t, 'belge tarihi'); yaz(x, 'hareket', v('yHar'), 'hareket kodu'); yaz(x, 'cari', v('yCari'), 'cari');
        ctx.kapat(); if (!n.length) return toast('Değişiklik yapılmadı'); I.save(l); ctx.yenile(); toast(`${r.no}: ${n.join(', ')} güncellendi`, 'success');
      } } });
  }

  /* ---------- e-Müstahsil ---------- */
  const MK = [{ k: 'eDurum', ad: 'e-Belge Durumu', w: 130, t: 'durum' }, { k: 'isyeri', ad: 'İşyeri Kodu', w: 100, gizli: true }, { k: 'tipi', ad: 'e-Belge Tipi', w: 110, sec: true, get: (r) => (r.tur === 'smm' ? 'e-SMM' : 'e-MM') }, { k: 'tarih', ad: 'Belge Tarihi', w: 110, t: 'tarih' }, { k: 'no', ad: 'Belge No', w: 178 }, { k: 'hareketAd', ad: 'Hareket Tipi', w: 230, sec: true }, { k: 'cari', ad: 'Cari Kodu', w: 100, gizli: true }, { k: 'cariAd', ad: 'Cari Adı', w: 190 }, { k: 'toplam', ad: 'Genel Toplam', w: 130, t: 'para', top: true }, { k: 'aciklama', ad: 'Açıklama 1', w: 200 }];
  const TIP = { k: 'tip', ad: 'Makbuz', t: 'sec', ops: [{ v: 'mustahsil', n: 'Müstahsil (e-MM)' }, { v: 'smm', n: 'Serbest meslek (e-SMM)' }], def: 'mustahsil', on: true };
  const mak = (f, t, uy) => E.belgeler(t).filter((r) => r.isyeri === f.isy && arada(r.tarih, f.tarih) && uy(r)).sort((a, b) => b.id - a.id), MDET = { baslik: 'Kalemler', kolon: KALEM, veri: kalem };
  X.tanim('e-mustahsil-gonderim', () => ({
    baslik: 'e-Belge Gönderim', ikon: 'upload', aciklama: 'Hazır müstahsil ve serbest meslek makbuzlarını GİB’e gönderin.', araIpucu: 'Makbuz no, cari…', sekme: [{ id: 'mustahsil', ad: 'Müstahsil (e-MM)' }, { id: 'smm', ad: 'Serbest meslek (e-SMM)' }], alan: [ISY, TARIH()], secim: true, bos: () => 'Gönderilecek makbuz yok', dugme: [{ id: 'gonder', ad: 'Gönder', ikon: 'upload', cls: 'btn--primary', secim: true }],
    veri: (f, id) => mak(f, id, (r) => r.eDurum === 'Hazır'), kolon: MK.filter((c) => c.k !== 'eDurum' && c.k !== 'tipi'), detay: MDET, islem: { gonder: (ctx) => gonder(ctx, ctx.secili(), 'makbuz', ['Durumlarını gör', 'e-mustahsil-durum-sorgulama.html']) },
  }));
  X.tanim('e-mustahsil-durum-sorgulama', () => ({
    baslik: 'e-Belge Durum Sorgulama', ikon: 'refresh', aciklama: 'Gönderilen makbuzların GİB’deki son durumu.', araIpucu: 'Makbuz no, cari…', sekme: DSEKME.filter((x) => x.id !== 'hata'), alan: [ISY, TARIH(), TIP], bos: (id) => (id === 'bekle' ? 'Yanıt bekleyen makbuz yok' : ''), dugme: [{ id: 'sorgula', ad: 'Durumları Sorgula', ikon: 'refresh', cls: 'btn--primary' }],
    veri: (f, id) => mak(f, f.tip, (r) => dUy(r, id)), kolon: [...MK.filter((c) => c.k !== 'tipi'), { k: 'gonderim', ad: 'Gönderim', w: 140, t: 'tarih', gizli: true }, { k: 'ettn', ad: 'ETTN', w: 310, gizli: true }], detay: MDET, islem: { sorgula: (ctx) => sorgula(ctx) },
  }));
})();
