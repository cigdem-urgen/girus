/* =========================================================
   girus · Hızlı Bilgi İzleme ekranları (motor: js/ekran.js)
   ========================================================= */
(() => {
  const O = window.ORTAK, E = window.EBELGE, F = window.FATURA, I = window.IRSALIYE, SP = window.SIPARIS, S = window.STOK, N = window.FINANS, X = window.EKRAN;
  const { $, esc, toast, today, fmt2, money, fmtDate, round2, parseNum, iso, xlsx, indir, ic } = O;
  const { ISY, TARIH, arada, ayBasi, yilBasi } = window.EORTAK;
  const yil = today().slice(0, 4);
  const FIRMA = { ...ISY, k: 'firma', ad: 'Firma' };
  const DURUM = { k: 'durum', ad: 'Durum', t: 'sec', ops: ['Aktif', 'Pasif', { v: 'Hepsi', n: 'Tümü' }], def: 'Aktif', on: true };
  const durumUy = (r, f) => f.durum === 'Hepsi' || r.aktif === (f.durum === 'Aktif');

  /* ---------- Hesap Hareket / Hesap Özeti paneli ---------- */
  // satirlar: { tarih, no, tur, acik, karsi, borc, alacak }
  const HK = [{ k: 'tarih', ad: 'Tarih', w: 104, t: 'tarih' }, { k: 'no', ad: 'Fiş/Belge No', w: 168 }, { k: 'tur', ad: 'İşlem', w: 140 }, { k: 'acik', ad: 'Açıklama', w: 240 }, { k: 'borc', ad: 'Borç', w: 120, t: 'para' }, { k: 'alacak', ad: 'Alacak', w: 120, t: 'para' }, { k: 'bakiye', ad: 'Bakiye', w: 130, t: 'para' }];
  function hesapPanel(ctx, baslik, alt, satirlar, para) {
    const hesapla = (a, b) => { const once = round2(satirlar.filter((r) => a && r.tarih < a).reduce((x, r) => x + r.borc - r.alacak, 0)); let t = once; const l = satirlar.filter((r) => arada(r.tarih, [a, b])).map((r) => ({ ...r, bakiye: (t = round2(t + r.borc - r.alacak)) })); return once ? [{ tarih: a, no: '', tur: 'Devir', acik: 'Önceki dönemden devir', borc: 0, alacak: 0, bakiye: once }, ...l] : l; };
    let bas = yil + '-01-01', bit = today();
    const hareketler = (el) => {
      el.innerHTML = `<div class="ek-aralik"><label class="form__label" for="hBas">Tarih</label><input class="input" type="date" id="hBas" value="${bas}"><span>–</span><input class="input" type="date" id="hBit" value="${bit}" aria-label="Bitiş tarihi"><span class="card__foot-gap"></span><button class="btn btn--sm" type="button" id="hExcel">${ic('download')}Excel</button></div><div id="hTablo"></div>`;
      const ciz = () => { const l = hesapla(bas, bit), t = (k) => round2(l.reduce((x, r) => x + r[k], 0)); $('#hTablo', el).innerHTML = l.length ? ctx.tablo(HK, l, para) + `<dl class="ek-toplam"><div><dt>Borç</dt><dd>${money(t('borc'), para)}</dd></div><div><dt>Alacak</dt><dd>${money(t('alacak'), para)}</dd></div><div><dt>Bakiye</dt><dd>${money(l[l.length - 1].bakiye, para)}</dd></div></dl>` : '<div class="empty-state"><strong>Bu aralıkta hareket yok</strong></div>'; };
      $('#hBas', el).addEventListener('change', (e) => { bas = e.target.value; ciz(); }); $('#hBit', el).addEventListener('change', (e) => { bit = e.target.value; ciz(); }); ciz();
      $('#hExcel', el).addEventListener('click', () => { const l = hesapla(bas, bit); if (!l.length) return toast('Aktarılacak hareket yok', 'error'); indir(`hesap-hareket-${today()}.xlsx`, xlsx('Hesap Hareket', [HK.map((c) => c.ad), ...l.map((r) => HK.map((c) => (c.t === 'tarih' ? fmtDate(r.tarih) : r[c.k])))])); toast('Hareketler Excel’e aktarıldı', 'success'); });
    };
    const ozet = (el) => { let t = 0; const l = AY.map((ay, i) => { const x = satirlar.filter((r) => r.tarih.slice(0, 7) === `${yil}-${String(i + 1).padStart(2, '0')}`), b = round2(x.reduce((y, r) => y + r.borc, 0)), c = round2(x.reduce((y, r) => y + r.alacak, 0)); t = round2(t + b - c); return { ay, say: x.length, borc: b, alacak: c, bakiye: t }; }); el.innerHTML = ctx.tablo([{ k: 'ay', ad: 'Ay', w: 120 }, { k: 'say', ad: 'Hareket', w: 90, t: 'adet' }, ...HK.slice(4)], l, para); };
    ctx.cekmece({ baslik, alt, sekme: [{ id: 'h', ad: 'Hareketler', ciz: hareketler }, { id: 'o', ad: `Aylık özet ${yil}`, ciz: ozet }] });
  }
  const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const ho = (satirlar, para) => ({ ac: (r, ctx) => hesapPanel(ctx, r.ad, r.kod, satirlar(r), para(r)) });

  /* ---------- Kasa ve Banka ---------- */
  X.tanim('kasa-izleme', () => ({
    baslik: 'Kasa İzleme', ikon: 'coins', aciklama: 'Kasa bakiyeleri. Hareketler için satıra tıklayın.', araIpucu: 'Kasa kodu ya da adı', alan: [FIRMA, DURUM],
    veri: (f) => N.KASA.filter((r) => r.firma === f.firma && durumUy(r, f)).map((r) => ({ ...r, bakiye: N.bakiye(r.kod), durum: r.aktif ? 'Aktif' : 'Pasif' })),
    kolon: [{ k: 'kod', ad: 'Kasa Kod', w: 140 }, { k: 'ad', ad: 'Kasa Adı', w: 260 }, { k: 'para', ad: 'Kasa Para Birimi', w: 140, sec: true }, { k: 'bakiye', ad: 'Bakiye', w: 150, t: 'para', top: true }, { k: 'muh', ad: 'Muhasebe Kodu', w: 140 }, { k: 'firma', ad: 'Firma Kod', w: 110 }, { k: 'durum', ad: 'Durum', w: 110, t: 'durum' }],
    ...ho((r) => N.hareket(r.kod), (r) => r.para),
  }));
  X.tanim('banka-izleme', () => ({
    baslik: 'Banka İzleme', ikon: 'home', aciklama: 'Banka hesap bakiyeleri. Hareketler için satıra tıklayın.', araIpucu: 'Hesap, IBAN, banka…', alan: [FIRMA, DURUM, { k: 'bpb', ad: 'Bakiye', t: 'sec', ops: [{ v: '1', n: 'Hesap parası' }, { v: '', n: 'TL karşılığı' }], def: '1', on: true }],
    veri: (f) => N.BANKA.filter((r) => r.firma === f.firma && durumUy(r, f)).map((r) => ({ ...r, hpara: r.para, para: f.bpb ? r.para : 'TRY', bakiye: round2(N.bakiye(r.kod) * (f.bpb ? 1 : r.kur)), nakitD: r.nakit })),
    kolon: [{ k: 'kod', ad: 'Banka Hesap No', w: 140 }, { k: 'ad', ad: 'Banka Hesap Adı', w: 210 }, { k: 'iban', ad: 'IBAN', w: 260 }, { k: 'hpara', ad: 'Banka Para Birimi', w: 140, sec: true }, { k: 'para', ad: 'Bakiye Para Birimi', w: 140, sec: true, gizli: true }, { k: 'bakiye', ad: 'Bakiye', w: 150, t: 'para', top: true }, { k: 'bkod', ad: 'Banka Kod', w: 100, gizli: true }, { k: 'bad', ad: 'Banka Adı', w: 200 }, { k: 'sad', ad: 'Şube Adı', w: 140 }, { k: 'muh', ad: 'Muhasebe Kodu', w: 130 }, { k: 'tip', ad: 'Hesap Tipi', w: 120, sec: true, gizli: true }, { k: 'nakitD', ad: 'Nakit Akışa Dahil', w: 140, t: 'bool', gizli: true }],
    ...ho((r) => N.hareket(r.kod), (r) => r.hpara),
  }));

  /* ---------- Çek/Senet ---------- */
  X.tanim('cek-senet-izleme', () => ({
    baslik: 'Çek/Senet İzleme', ikon: 'receipt', aciklama: 'Alınan ve verilen çek ve senetlerin vade ve pozisyonlarını izleyin.',
    araIpucu: 'Portföy no, borçlu, seri…', sekme: [{ id: 'acik', ad: 'Vadesi beklenen' }, { id: 'KRS', ad: 'Karşılıksız', uyari: true }, { id: 'biten', ad: 'Kapanan' }, { id: 'bos', ad: 'Kullanılmayan firma çekleri' }],
    alan: [ISY, { k: 'vade', ad: 'Vade Tarihi', t: 'tarih2' }, { k: 'grup', ad: 'Yön', t: 'sec', ops: [{ v: '', n: 'Tümü' }, { v: 'ALINAN', n: 'Alınan' }, { v: 'VERİLEN', n: 'Verilen' }], on: true }, { k: 'tur', ad: 'Çek/Senet', t: 'sec', ops: [{ v: '', n: 'Tümü' }, 'Çek', 'Senet'] }, { k: 'para', ad: 'Para Birimi', t: 'sec', ops: [{ v: '', n: 'Tümü' }, 'TRY', 'EUR', 'USD'] }, { k: 'tutar', ad: 'Tutar', t: 'metin2' }, { k: 'giris', ad: 'Giriş Hesabı', t: 'lk', ops: () => [...E.cariler(), ...N.BANKA.map((x) => ({ v: x.kod, n: x.ad }))] }],
    bos: (id) => ({ acik: 'Vadesi beklenen çek ya da senet yok', KRS: 'Karşılıksız çek yok' }[id]),
    veri: (f, id) => { const [a, b] = f.tutar.map(parseNum), grup = (r) => { const k = r.poz[r.poz.length - 1].kod; return k === 'BOS' ? 'bos' : k === 'KRS' ? 'KRS' : ['PRT', 'BNK', 'TEM', 'VRL'].includes(k) ? 'acik' : 'biten'; }; return window.TANIM.gorCek(N.CEK).filter((r) => r.isyeri === f.isy && grup(r) === id && (!f.tur || r.tur === f.tur) && (!f.para || r.para === f.para) && arada(r.vade, f.vade) && (!f.tutar[0] || r.tutar >= a) && (!f.tutar[1] || r.tutar <= b) && (!f.grup || r.grup === f.grup) && (!f.giris || r.giris === f.giris)).sort((x, y) => (x.vade || '9').localeCompare(y.vade || '9')).map((r) => { const s = r.poz[r.poz.length - 1]; return { ...r, pozKod: s.kod, pozAd: s.ad, yp: round2(r.tutar * r.kur), girisAd: N.hesapAd(r.giris), cikisAd: N.hesapAd(r.cikis), gec: r.vade && ['PRT', 'BNK', 'TEM', 'VRL', 'KRS'].includes(s.kod) ? Math.round((new Date(r.vade) - new Date(today())) / 864e5) : '' }; }); },
    kolon: [{ k: 'tur', ad: 'Çek/Senet', w: 100, sec: true }, { k: 'keside', ad: 'Keşide', w: 100, sec: true }, { k: 'no', ad: 'Portföy No', w: 110 }, { k: 'vade', ad: 'Vade Tarihi', w: 110, t: 'tarih' }, { k: 'gec', ad: 'Kalan Gün', w: 100, t: 'adet' }, { k: 'tutar', ad: 'Belge Para Tutarı', w: 140, t: 'para', top: true }, { k: 'pozAd', ad: 'Pozisyon', w: 140, sec: true, html: (r) => `<span class="rep-badge rep-badge--${{ PRT: 'blue', BNK: 'amber', TEM: 'amber', TAH: 'green', ODN: 'green', CIR: 'gray', KRS: 'red', VRL: 'amber', BOS: 'gray' }[r.pozKod]}">${r.pozAd}</span>` }, { k: 'borclu', ad: 'Borçlu', w: 190 }, { k: 'seri', ad: 'Seri No', w: 110 }, { k: 'kur', ad: 'Kur', w: 90, t: 'num', gizli: true }, { k: 'yp', ad: 'Yerel Para Tutarı (₺)', w: 150, t: 'num', gizli: true }, { k: 'yer', ad: 'Keşideci Yeri', w: 110, gizli: true }, { k: 'giris', ad: 'Giriş Hesap Kodu', w: 130, gizli: true }, { k: 'girisAd', ad: 'Giriş Hesap Adı', w: 190 }, { k: 'cikisAd', ad: 'Çıkış Hesap Adı', w: 190 }],
    detay: { baslik: 'Pozisyon Hareketleri', veri: (r) => r.poz.map((p, i) => ({ ...p, sira: i + 1, hesapAd: N.hesapAd(p.hesap) })), kolon: [{ k: 'sira', ad: 'Sıra', w: 70 }, { k: 'tarih', ad: 'Belge Tarihi', w: 120, t: 'tarih' }, { k: 'kod', ad: 'Pozisyon Kodu', w: 130 }, { k: 'ad', ad: 'Pozisyon Adı', w: 180 }, { k: 'hesap', ad: 'Hesap Kodu', w: 130 }, { k: 'hesapAd', ad: 'Hesap Adı', w: 240 }] },
  }));

  /* ---------- Muhasebe ---------- */
  const muhSatir = (r) => N.yevmiye().filter((h) => N.altinda(r.kod, h.kod)).map((h) => ({ ...h, tur: h.kaynak }));
  X.tanim('muhasebe-izleme', () => ({
    baslik: 'Muhasebe İzleme', ikon: 'book', aciklama: 'Hesapların TL bakiyeleri; üst hesaplar alt hesapları kapsar. Hareketler için satıra tıklayın.', araIpucu: 'Hesap kodu ya da adı', alan: [FIRMA, DURUM, { k: 'har', ad: 'Yalnız hareketi olanlar', t: 'sw', def: true, on: true }],
    veri: (f) => { const l = N.yevmiye(); return N.PLAN.filter((p) => p.firma === f.firma && durumUy(p, f)).map((p) => { const h = l.filter((x) => N.altinda(p.kod, x.kod)), b = round2(h.reduce((s, x) => s + x.borc, 0)), a = round2(h.reduce((s, x) => s + x.alacak, 0)); return { ...p, id: p.kod, borc: b, alacak: a, bakiye: round2(b - a), yon: b > a ? 'Borç' : b < a ? 'Alacak' : '', say: h.length }; }).filter((r) => !f.har || r.say); },
    kolon: [{ k: 'kod', ad: 'Hesap Kod', w: 140 }, { k: 'ad', ad: 'Hesap Adı', w: 320, html: (r) => `<span style="padding-left:${(r.kod.split(' ').length - 1 + Math.min(r.kod.split(' ')[0].length, 3) - 1) * 12}px">${esc(r.ad)}</span>` }, { k: 'borc', ad: 'Borç', w: 140, t: 'para' }, { k: 'alacak', ad: 'Alacak', w: 140, t: 'para' }, { k: 'bakiye', ad: 'Bakiye', w: 140, t: 'para' }, { k: 'yon', ad: 'B/A', w: 90, sec: true }, { k: 'say', ad: 'Hareket', w: 90, t: 'adet' }],
    ...ho(muhSatir, () => 'TRY'),
  }));

  /* ---------- Belge listesi paneli ---------- */
  const link = (yol) => (r) => (r.belgeId ? `<a class="ek-link" href="${yol(r)}">${esc(r.no)}</a>` : esc(r.no));
  const YOL = { Fatura: (r) => `index.html?id=${r.belgeId}`, İrsaliye: (r) => `irsaliye-giris.html?id=${r.belgeId}`, Sipariş: () => 'siparis-sevk.html' };
  const BK = (tur) => [{ k: 'tarih', ad: 'Tarih', w: 104, t: 'tarih' }, { k: 'no', ad: 'Belge No', w: 170, html: link(YOL[tur]) }, { k: 'turAd', ad: 'Hareket', w: 170 }, { k: 'cariAd', ad: 'Cari', w: 190 }, { k: 'qty', ad: 'Miktar', w: 90, t: 'num' }, { k: 'price', ad: 'Birim Fiyat', w: 116, t: 'para' }, { k: 'tutar', ad: 'Tutar', w: 126, t: 'para' }];
  const belgeSatir = (code, L, H, uy) => L.filter(uy).flatMap((r) => r.lines.filter((x) => x.code === code).map((x) => ({ belgeId: r.id, tarih: r.tarih, no: r.no, turAd: H[r.hareket] || r.hareket, cariAd: E.cariAd(r.cari), qty: x.qty, price: x.price, para: r.para, tutar: round2((F.iade(r.hareket) ? -1 : 1) * x.qty * x.price) }))).sort((a, b) => b.tarih.localeCompare(a.tarih));

  /* ---------- Hizmet ---------- */
  X.tanim('hizmet-izleme', () => {
    const uy = (f) => (r) => r.isyeri === f.firma && arada(r.tarih, f.tarih) && r.durum !== 'İptal';
    const sek = (ctx, r, id, ad, L, H, tur) => ({ id, ad, ciz: (el) => { el.innerHTML = ctx.tablo(BK(tur), belgeSatir(r.kod, L, H, uy(ctx.f)), 'TRY'); } });
    return {
      baslik: 'Hizmet İzleme', ikon: 'tag', aciklama: 'Hizmet ve gider kartlarının alış ve satış tutarları. Belgeler için satıra tıklayın.', araIpucu: 'Hizmet kodu ya da adı',
      alan: [FIRMA, TARIH(yilBasi, 'Tarih'), { k: 'dahil', ad: 'Tutara dahil', t: 'coklu', ops: [{ k: 'irs', ad: 'İrsaliyeler', def: true }, { k: 'sip', ad: 'Siparişler' }] }],
      veri: (f) => { const g = new Map(), ekle = (L, alis) => L.filter(uy(f)).forEach((r) => r.lines.filter((l) => !S.KART.some((k) => k.v === l.code)).forEach((l) => { const x = g.get(l.code) || { id: l.code, isyeri: r.isyeri, kod: l.code, ad: l.name, alis: 0, satis: 0, grup: /^7/.test(l.code) ? 'GİDER' : /^1/.test(l.code) ? 'MALZEME' : 'HİZMET' }; x[alis(r) ? 'alis' : 'satis'] += l.qty * l.price * (r.kur || 1); g.set(l.code, x); })); ekle(F.load(), (r) => F.tipOf(r.hareket) === 'Alış'); if (f.irs) ekle(I.load().filter((r) => r.durum === 'İrsaliye'), (r) => r.hareket === 'IRS-201'); if (f.sip) ekle(SP.load().filter((r) => r.durum === 'Açık'), () => false); return [...g.values()].map((x) => ({ ...x, alis: round2(x.alis), satis: round2(x.satis), fark: round2(x.satis - x.alis) })); },
      kolon: [{ k: 'isyeri', ad: 'İşyeri Kodu', w: 110 }, { k: 'kod', ad: 'Hizmet Kodu', w: 130 }, { k: 'ad', ad: 'Hizmet Adı', w: 260 }, { k: 'alis', ad: 'YP Alış Tutar', w: 140, t: 'para', top: true }, { k: 'satis', ad: 'YP Satış Tutar', w: 140, t: 'para', top: true }, { k: 'fark', ad: 'Fark', w: 140, t: 'para', top: true }, { k: 'grup', ad: 'Hizmet Grup Kodu', w: 140, sec: true }],
      ac: (r, ctx) => ctx.cekmece({ baslik: r.ad, alt: r.kod, sekme: [sek(ctx, r, 'f', 'Faturalar', F.load(), F.HAREKET, 'Fatura'), sek(ctx, r, 'i', 'İrsaliyeler', I.load(), I.HAREKET, 'İrsaliye'), sek(ctx, r, 's', 'Siparişler', SP.load(), SP.HAREKET, 'Sipariş')] }),
    };
  });

  /* ---------- Ortalama Vade ---------- */
  X.tanim('ortalama-vade', () => {
    let l = [{ v: '', t: 0 }, { v: '', t: 0 }]; const kab = (s) => $('#ovKart ' + s);
    const gecerli = () => l.filter((x) => x.v && x.t > 0);
    function hesapla() { const g = gecerli(), top = round2(g.reduce((s, x) => s + x.t, 0)); $('#ovTop').textContent = money(top); if (!g.length) { $('#ovVade').textContent = '-'; $('#ovGun').textContent = '-'; return false; } const D = (s) => new Date(s + 'T12:00:00'), ilkG = D(g.map((x) => x.v).sort()[0]), gun = Math.round(g.reduce((s, x) => s + x.t * ((D(x.v) - ilkG) / 864e5), 0) / g.reduce((s, x) => s + x.t, 0)), d = new Date(ilkG); d.setDate(d.getDate() + gun); const f = Math.round((d - D(today())) / 864e5); $('#ovVade').textContent = fmtDate(iso(d)); $('#ovGun').textContent = f === 0 ? 'Bugün' : f > 0 ? `${f} gün sonra` : `${-f} gün önce`; return true; }
    function ciz() { kab('tbody').innerHTML = l.map((x, i) => `<tr><td class="num">${i + 1}</td><td><input class="input" type="date" data-v="${i}" value="${x.v}" aria-label="Vade tarihi"></td><td><input class="input num" data-t="${i}" value="${x.t ? fmt2.format(x.t) : ''}" inputmode="decimal" autocomplete="off" aria-label="Tutar"></td><td class="col-check"><button class="btn btn--icon btn--sm btn--danger-ghost" type="button" data-sil="${i}" aria-label="Satırı sil">${ic('trash')}</button></td></tr>`).join('') || '<tr class="empty"><td colspan="4"><div class="empty-state"><strong>Satır yok</strong></div></td></tr>'; hesapla(); }
    const ekle = () => { l.push({ v: '', t: 0 }); ciz(); kab(`[data-v="${l.length - 1}"]`).focus(); };
    return {
      baslik: 'Ortalama Vade Hesaplama', ikon: 'calendar', aciklama: 'Farklı vadelerdeki tutarların, tutarla ağırlıklı ortalama vadesini bulur.', dugme: [{ id: 'temizle', ad: 'Temizle', ikon: 'x' }, { id: 'hesapla', ad: 'Hesapla', ikon: 'calc', cls: 'btn--primary' }],
      altHtml: `<div class="ek-ozet" aria-live="polite"><div><span>Toplam Tutar</span><b id="ovTop"></b></div><div><span>Ortalama Vade Tarihi</span><b id="ovVade"></b></div><div><span>Bugüne Göre</span><b id="ovGun"></b></div></div><section class="card card--table" id="ovKart" aria-labelledby="h-ov"><header class="card__head"><h2 id="h-ov">Vadeler</h2><button class="btn btn--sm" type="button" id="ovEkle">${ic('plus')}Satır Ekle</button></header><div class="table-wrap"><table class="lines mm-lines" style="min-width:0"><colgroup><col style="width:70px"><col style="width:220px"><col style="width:240px"><col></colgroup><thead><tr><th class="col-num">Sıra</th><th>Vade Tarihi</th><th class="col-num">Tutar</th><th><span class="sr-only">Sil</span></th></tr></thead><tbody></tbody></table></div></section>`,
      kuruldu() {
        ciz(); $('#ovEkle').addEventListener('click', ekle); const k = $('#ovKart');
        k.addEventListener('input', (e) => { const el = e.target; if (el.dataset.v !== undefined) l[+el.dataset.v].v = el.value; else { const n = parseNum(el.value); el.classList.toggle('is-invalid', Number.isNaN(n) || n < 0); l[+el.dataset.t].t = Number.isNaN(n) ? 0 : n; } hesapla(); });
        k.addEventListener('focusout', (e) => { const el = e.target; if (el.dataset.t !== undefined && el.value.trim() && !el.classList.contains('is-invalid')) el.value = fmt2.format(parseNum(el.value)); });
        k.addEventListener('keydown', (e) => { if (e.key === 'Enter' && +e.target.dataset.t === l.length - 1) { e.preventDefault(); ekle(); } });
        k.addEventListener('click', (e) => { const b = e.target.closest('[data-sil]'); if (b) { l.splice(+b.dataset.sil, 1); ciz(); } });
      },
      islem: { temizle: () => { l = [{ v: '', t: 0 }, { v: '', t: 0 }]; ciz(); }, hesapla: () => { const i = l.findIndex((x) => (x.v && !(x.t > 0)) || (!x.v && x.t > 0)); if (i >= 0) { const el = kab(l[i].v ? `[data-t="${i}"]` : `[data-v="${i}"]`); el.classList.add('is-invalid'); el.focus(); return toast(`${i + 1}. satırda ${l[i].v ? 'tutar' : 'vade tarihi'} eksik`, 'error'); } if (!hesapla()) return toast('En az bir vade ve tutar girin', 'error'); toast(`Ortalama vade ${$('#ovVade').textContent}`, 'success'); } },
    };
  });

  /* ---------- Kar Merkezi ---------- */
  X.tanim('kar-merkezi-izleme', () => {
    return {
      baslik: 'Kâr Merkezi İzleme', ikon: 'chart', aciklama: 'Kâr merkezlerine yazılan gelir ve gider hareketlerini izleyin.',
      araIpucu: 'Fiş no, açıklama…', sekme: [{ id: '', ad: 'Tümü' }, { id: 'Gelir', ad: 'Gelir' }, { id: 'Gider', ad: 'Gider' }], alan: [ISY, TARIH(ayBasi), { k: 'km', ad: 'Kâr merkezi', t: 'sec', ops: [{ v: '', n: 'Tümü' }, ...N.KM.map((x) => ({ v: x.v, n: `${x.v} · ${x.n}` }))], on: true }, { k: 'kay', ad: 'Kaynak', t: 'sec', ops: [{ v: '', n: 'Tümü' }, 'Fatura', 'Kasa', 'Banka'] }],
      ozet: (l) => { const g = round2(l.reduce((x, r) => x + r.aYpb, 0)), c = round2(l.reduce((x, r) => x + r.bYpb, 0)); return [['Gelir (₺)', money(g)], ['Gider (₺)', money(c)], ['Net (₺)', money(round2(g - c))]]; },
      veri: (f, id) => {
        const irs = Object.fromEntries(I.load().map((r) => [r.no, r.km])), l = [];
        F.load().filter((r) => r.durum !== 'İptal' && r.durum !== 'Taslak' && r.isyeri === f.isy).forEach((r) => { const sat = F.tipOf(r.hareket) === 'Satış', net = round2(F.net(r)); l.push({ id: 'F' + r.id, belgeId: r.id, tarih: r.tarih, no: r.no, km: irs[r.irs] || (r.para === 'TRY' ? 'KM01' : 'KM03'), gg: sat ? 'Gelir' : 'Gider', borc: sat ? 0 : net, alacak: sat ? net : 0, para: r.para, kur: r.kur || 1, hesap: sat ? (r.para === 'TRY' ? '600 01 001' : '601 01 001') : '153 01 001', kaynak: 'Fatura', acik: E.cariAd(r.cari) }); });
        if (f.isy === 'ZDTEST') [...N.KASA, ...N.BANKA].forEach((h) => N.hareket(h.kod).filter((x) => /^7/.test(x.karsi)).forEach((x) => l.push({ id: 'H' + x.id, tarih: x.tarih, no: x.no, km: 'KM01', gg: 'Gider', borc: x.alacak, alacak: 0, para: h.para, kur: h.kur, hesap: x.karsi, kaynak: N.KASA.includes(h) ? 'Kasa' : 'Banka', acik: x.acik })));
        let t = 0; const c = l.filter((r) => arada(r.tarih, f.tarih) && (!f.km || r.km === f.km) && (!id || r.gg === id) && (!f.kay || r.kaynak === f.kay)).sort((a, b) => a.tarih.localeCompare(b.tarih)).map((r) => { const b = round2(r.borc * r.kur), a = round2(r.alacak * r.kur); t = round2(t + a - b); return { ...r, bYpb: b, aYpb: a, ypb: t, kmAd: N.KM.find((k) => k.v === r.km).n, hesapAd: N.hesapAd(r.hesap) }; }); return c;
      },
      kolon: [{ k: 'tarih', ad: 'Belge Tarihi', w: 106, t: 'tarih' }, { k: 'no', ad: 'Fiş No', w: 170 }, { k: 'km', ad: 'Kâr Merkezi', w: 100, sec: true }, { k: 'kmAd', ad: 'Kâr Merkezi Adı', w: 160, gizli: true }, { k: 'gg', ad: 'Gelir/Gider', w: 100, sec: true }, { k: 'borc', ad: 'Borç', w: 120, t: 'para', top: true }, { k: 'alacak', ad: 'Alacak', w: 120, t: 'para', top: true }, { k: 'kur', ad: 'Kur', w: 80, t: 'num', gizli: true }, { k: 'bYpb', ad: 'Borç YPB (₺)', w: 130, t: 'num', top: true, gizli: true }, { k: 'aYpb', ad: 'Alacak YPB (₺)', w: 130, t: 'num', top: true, gizli: true }, { k: 'ypb', ad: 'Yürüyen Net (₺)', w: 130, t: 'num' }, { k: 'hesap', ad: 'Muhasebe Kodu', w: 130 }, { k: 'hesapAd', ad: 'Hesap Adı', w: 190, gizli: true }, { k: 'kaynak', ad: 'Kaynak', w: 100, sec: true }, { k: 'acik', ad: 'Açıklama', w: 200 }],
    };
  });

  /* ---------- Stok İzleme ---------- */
  X.tanim('stok-izleme', () => {
    const EKS = [{ k: 'tarih', ad: 'Tarih', w: 104, t: 'tarih' }, { k: 'no', ad: 'Belge No', w: 170, html: (r) => (YOL[r.kaynak] ? link(YOL[r.kaynak])(r) : esc(r.no)) }, { k: 'kaynak', ad: 'Kaynak', w: 90 }, { k: 'cariAd', ad: 'Cari', w: 180 }, { k: 'depot', ad: 'Depo', w: 76 }, { k: 'g', ad: 'Giren', w: 90, t: 'num' }, { k: 'c', ad: 'Çıkan', w: 90, t: 'num' }, { k: 'kalan', ad: 'Kalan', w: 100, t: 'num' }];
    const fiyat = (ctx, r, alis) => { const l = belgeSatir(r.code, F.load().filter((r) => r.durum !== 'İptal'), F.HAREKET, (r) => (F.tipOf(r.hareket) === 'Alış') === alis), g = new Map(); l.forEach((x) => { const k = `${x.cariAd}|${x.para}`; if (!g.has(k)) g.set(k, { cariAd: x.cariAd, para: x.para, son: x.price, tarih: x.tarih, no: x.no, belgeId: x.belgeId, min: x.price, max: x.price, q: 0, t: 0 }); const y = g.get(k); y.min = Math.min(y.min, x.price); y.max = Math.max(y.max, x.price); y.q += x.qty; y.t += x.tutar; }); return ctx.tablo([{ k: 'cariAd', ad: 'Cari', w: 200 }, { k: 'tarih', ad: 'Son Tarih', w: 110, t: 'tarih' }, { k: 'no', ad: 'Son Fatura', w: 170, html: link(YOL.Fatura) }, { k: 'son', ad: 'Son Fiyat', w: 110, t: 'para' }, { k: 'ort', ad: 'Ort. Fiyat', w: 110, t: 'para' }, { k: 'min', ad: 'En Düşük', w: 110, t: 'para' }, { k: 'max', ad: 'En Yüksek', w: 110, t: 'para' }], [...g.values()].map((y) => ({ ...y, ort: round2(y.t / y.q) })), 'TRY'); };
    // Seçili stokun bütün bilgileri tek panelde, sekmelerle
    const ac = (r, ctx) => {
      const S1 = (id, ad, html) => ({ id, ad, ciz: (el) => { el.innerHTML = html(); } }), topla = (l, x) => l.reduce((t, y) => t + y[x], 0);
      const bel = (alis) => { const uy = (x) => (x.hareket.startsWith('FTA') || x.hareket.startsWith('IRS-2')) === alis, F1 = belgeSatir(r.code, F.load().filter((x) => x.durum !== 'İptal'), F.HAREKET, uy), I1 = belgeSatir(r.code, I.load(), I.HAREKET, uy); return `<h3 class="form__group">Faturalar</h3>${ctx.tablo(BK('Fatura'), F1, 'TRY')}<h3 class="form__group">İrsaliyeler</h3>${ctx.tablo(BK('İrsaliye'), I1, 'TRY')}`; };
      ctx.cekmece({ baslik: r.name, alt: `${r.code} · ${r.depot}`, sekme: [
        S1('e', 'Ekstre', () => { let t = 0; return ctx.tablo(EKS, window.TANIM.cariGizle(S.hareketler().filter((h) => h.code === r.code && h.depot === r.depot)).map((h) => ({ ...h, cariAd: h.cari ? E.cariAd(h.cari) : '', g: h.yon === 'Giriş' ? h.qty : 0, c: h.yon === 'Çıkış' ? h.qty : 0, kalan: (t += h.yon === 'Giriş' ? h.qty : -h.qty) }))); }),
        S1('d', 'Depolar', () => { const l = S.durum(ctx.f.isy).filter((x) => x.code === r.code), A = ['giren', 'cikan', 'miktar', 'alinanSip', 'serbest']; return ctx.tablo([{ k: 'depot', ad: 'Depo', w: 110 }, { k: 'giren', ad: 'Giren', w: 120, t: 'num' }, { k: 'cikan', ad: 'Çıkan', w: 120, t: 'num' }, { k: 'miktar', ad: 'Mevcut', w: 120, t: 'num' }, { k: 'alinanSip', ad: 'Alınan Sipariş', w: 130, t: 'num' }, { k: 'serbest', ad: 'Serbest', w: 120, t: 'num' }], [...l, { depot: 'Toplam', ...Object.fromEntries(A.map((x) => [x, topla(l, x)])) }]); }),
        S1('s', 'Satışlar', () => bel(false)), S1('a', 'Alışlar', () => bel(true)),
        S1('f', 'Fiyatlar', () => `<h3 class="form__group">Satış fiyatları</h3>${fiyat(ctx, r, false)}<h3 class="form__group">Alış fiyatları</h3>${fiyat(ctx, r, true)}`)] });
    };
    return {
      baslik: 'Stok İzleme', ikon: 'box', aciklama: 'Depo bazında stok miktarları. Ekstre, belgeler ve fiyatlar için satıra tıklayın.', araIpucu: 'Stok kodu, adı, barkod…',
      sekme: [{ id: '', ad: 'Tümü' }, { id: 'var', ad: 'Stokta olan' }, { id: 'az', ad: 'Emniyet altı', uyari: true }],
      alan: [ISY, { k: 'depo', ad: 'Depo', t: 'lk', ops: E.DEPOLAR, on: true }, { k: 'kat', ad: 'Kategori', t: 'sec', ops: [{ v: '', n: 'Tümü' }, ...S.KATEGORI], on: true }, { k: 'oz1', ad: 'Özel Kod 1', t: 'lk', ops: [{ v: 'TEK', n: 'Tek ürün' }, { v: 'SET', n: 'Set ürün' }] }],
      veri: (f, id) => S.durum(f.isy).filter((r) => (!f.depo || r.depot === f.depo) && (!f.kat || r.kart.kategori === f.kat) && (!f.oz1 || r.kart.oz1 === f.oz1) && (!f.oz1 || r.kart.oz1 === f.oz1)).map((r) => ({ ...r, kategori: r.kart.kategori, barkod: r.kart.barkod, emniyet: r.kart.emniyet, max: r.kart.max, marka: r.kart.marka, seviye: r.miktar < 0 ? 'Negatif' : r.miktar < r.kart.emniyet ? 'Emniyet altı' : 'Yeterli', girenTutar: round2(r.girenTutar) })).filter((r) => !id || (id === 'az' ? r.seviye !== 'Yeterli' : r.miktar > 0)),
      kolon: [{ k: 'depot', ad: 'Depo Kod', w: 96, sec: true }, { k: 'code', ad: 'Stok Kod', w: 160 }, { k: 'name', ad: 'Stok Adı', w: 280 }, { k: 'unit', ad: 'Stok Takip Birim', w: 120, sec: true }, { k: 'miktar', ad: 'Takip Birim Miktar', w: 140, t: 'num' }, { k: 'seviye', ad: 'Seviye', w: 120, sec: true, html: (r) => `<span class="rep-badge rep-badge--${{ Negatif: 'red', 'Emniyet altı': 'amber', Yeterli: 'green' }[r.seviye]}">${r.seviye}</span>` }, { k: 'emniyet', ad: 'Emniyet Stok Miktarı', w: 150, t: 'num' }, { k: 'max', ad: 'Max Stok Miktarı', w: 140, t: 'num', gizli: true }, { k: 'alinanSip', ad: 'Alınan Sipariş Miktarı', w: 160, t: 'num' }, { k: 'serbest', ad: 'Serbest Stok Miktarı', w: 150, t: 'num' }, { k: 'giren', ad: 'Giren Miktar', w: 120, t: 'num', gizli: true }, { k: 'girenTutar', ad: 'Giren Tutar', w: 130, t: 'para', gizli: true }, { k: 'marka', ad: 'Marka Kodu', w: 110, gizli: true }, { k: 'kategori', ad: 'Kategori', w: 110, sec: true, gizli: true }, { k: 'barkod', ad: 'Barkod', w: 140, gizli: true }],
      ac,
    };
  });

  /* ---------- Seri İzleme ---------- */
  X.tanim('seri-izleme', () => ({
    baslik: 'Seri İzleme', ikon: 'barcode', aciklama: 'Seri numarasının nerede olduğunu ve bütün hareketlerini izleyin.',
    araIpucu: 'Seri numarası ara', sekme: [{ id: '', ad: 'Tümü' }, { id: 'Giriş', ad: 'Depoda' }, { id: 'Çıkış', ad: 'Müşteride' }], alan: [ISY, { k: 'depo', ad: 'Depo', t: 'lk', ops: E.DEPOLAR, on: true }, { k: 'stok', ad: 'Stok', t: 'lk', ops: () => S.KART }, { k: 'cari', ad: 'Cari', t: 'lk', ops: () => E.cariler() }],
    veri: (f, id) => S.seriler().filter((r) => r.isyeri === f.isy && (!id || r.yon === id) && (!f.depo || r.depot === f.depo) && (!f.stok || r.code === f.stok) && (!f.cari || r.har.some((h) => h.cari === f.cari))),
    kolon: [{ k: 'isyeri', ad: 'İşyeri Kodu', w: 104, gizli: true }, { k: 'no', ad: 'Seri No', w: 140 }, { k: 'seri2', ad: 'Seri No-2', w: 100, gizli: true }, { k: 'code', ad: 'Stok Kodu', w: 110 }, { k: 'name', ad: 'Stok Adı', w: 220 }, { k: 'yer', ad: 'Bulunduğu Yer', w: 130, sec: true, get: (r) => (r.yon === 'Çıkış' ? 'Müşteride' : 'Depoda') }, { k: 'depot', ad: 'Depo Kodu', w: 100, sec: true }, { k: 'raf', ad: 'Raf', w: 80 }, { k: 'yon', ad: 'Son Giriş/Çıkış', w: 130, sec: true }, { k: 'cari', ad: 'Cari Kodu', w: 100 }, { k: 'cariAd', ad: 'Cari Adı', w: 180, get: (r) => (r.cari ? E.cariAd(r.cari) : '') }, { k: 'tarih', ad: 'İşlem Tarihi', w: 110, t: 'tarih' }],
    detay: { baslik: 'Hareketler', veri: (r) => r.har.map((h) => ({ ...h, depot: r.depot, cariAd: h.cari ? E.cariAd(h.cari) : '', kaynak: h.no === 'DEVİR' ? 'Devir' : h.fis ? 'Seri Fişi' : 'İrsaliye' })), kolon: [{ k: 'tarih', ad: 'İşlem Tarihi', w: 120, t: 'tarih' }, { k: 'yon', ad: 'Giriş/Çıkış', w: 110 }, { k: 'depot', ad: 'Depo Kodu', w: 110 }, { k: 'cari', ad: 'Cari Kodu', w: 110 }, { k: 'cariAd', ad: 'Cari Adı', w: 200 }, { k: 'kaynak', ad: 'Kaynak', w: 110 }, { k: 'no', ad: 'Belge No', w: 178 }, { k: 'acik', ad: 'Açıklama', w: 180 }] },
  }));

  /* ---------- Fatura Fiyat İzleme ---------- */
  X.tanim('fatura-fiyat-izleme', () => ({
    baslik: 'Fatura Fiyat İzleme', ikon: 'tag', aciklama: 'Bir stokun alış ve satış faturalarındaki fiyatlarını karşılaştırın.',
    araIpucu: 'Stok, cari, fatura no…', sekme: [{ id: 'Satış', ad: 'Satış fiyatları' }, { id: 'Alış', ad: 'Alış fiyatları' }], alan: [ISY, TARIH(yilBasi, 'Fatura Tarihi'), { k: 'stok', ad: 'Stok', t: 'sec', ops: [{ v: '', n: 'Tüm stoklar' }, ...S.KART.map((x) => ({ v: x.v, n: x.n }))], on: true }],
    veri: (f, id) => F.load().filter((r) => r.durum !== 'İptal' && F.tipOf(r.hareket) === id && r.isyeri === f.isy && arada(r.tarih, f.tarih)).flatMap((r) => r.lines.filter((l) => S.KART.some((k) => k.v === l.code) && (!f.stok || l.code === f.stok)).map((l, i) => { const lf = l.listeFiyat || l.price; return { id: r.id, _k: i, belgeId: r.id, yon: F.tipOf(r.hareket), code: l.code, name: l.name, cari: r.cari, cariAd: E.cariAd(r.cari), no: r.no, tarih: r.tarih, qty: l.qty, price: lf, para: r.para, kdvD: 'Hariç', kdv: F.KDV * 100, isk: round2((lf - l.price) * l.qty), net: l.price, tutar: round2(l.price * l.qty), kaynak: r.kaynak || 'Elle', yp: l.price * (r.kur || 1) }; })).sort((a, b) => b.tarih.localeCompare(a.tarih)),
    kolon: [{ k: 'code', ad: 'Stok Kodu', w: 156, gizli: true }, { k: 'name', ad: 'Stok Adı', w: 220 }, { k: 'cari', ad: 'Cari Kodu', w: 100 }, { k: 'cariAd', ad: 'Cari Adı', w: 180 }, { k: 'no', ad: 'Fatura No', w: 178, html: link(YOL.Fatura) }, { k: 'tarih', ad: 'Fatura Tarihi', w: 110, t: 'tarih' }, { k: 'qty', ad: 'Miktar', w: 90, t: 'num' }, { k: 'price', ad: 'Belge Br. Fiyat', w: 120, t: 'para' }, { k: 'kdvD', ad: 'KDV Durumu', w: 110, gizli: true }, { k: 'kdv', ad: 'KDV Oranı', w: 96, t: 'yuzde' }, { k: 'isk', ad: 'İskonto Tutarı', w: 120, t: 'para', gizli: true }, { k: 'net', ad: 'İskontolu Birim Fiyat', w: 150, t: 'para' }, { k: 'tutar', ad: 'İskontolu Tutar', w: 130, t: 'para' }, { k: 'kaynak', ad: 'Kaynak', w: 100, sec: true, gizli: true }],
    // Tek stok seçilince fiyat özeti
    ozet: (l, f) => { if (!f.stok || !l.length) return []; const q = l.reduce((x, r) => x + r.qty, 0), y = l.map((r) => r.yp); return [['Son fiyat', money(l[0].net, l[0].para)], ['Ortalama (₺)', money(l.reduce((x, r) => x + r.yp * r.qty, 0) / q)], ['En düşük (₺)', money(Math.min(...y))], ['En yüksek (₺)', money(Math.max(...y))]]; },
  }));

  /* ---------- Kullanıcı Sorgu Listesi ---------- */
  const SKEY = 'girus.kullaniciSorgu.v1', SORGU = [{ id: 1, ekran: 'PSM2001', ad: 'Bu ayın faturaları', acik: 'Fatura Listesi raporunu açar', yol: 'rapor-fatura.html' }, { id: 2, ekran: 'INV8010', ad: 'Müşterideki seriler', acik: 'Seri İzleme ekranını açar', yol: 'seri-izleme.html' }];
  const YENI = [{ id: 3, ekran: 'PSM2166', ad: 'Gönderilecek irsaliyeler', acik: 'e-İrsaliye Gönderim ekranını açar', yol: 'e-irsaliye-gonderim.html' }, { id: 4, ekran: 'FIN1107', ad: 'Vadesi yaklaşan çekler', acik: 'Çek/Senet İzleme ekranını açar', yol: 'cek-senet-izleme.html' }];
  X.tanim('kullanici-sorgu-listesi', () => ({
    baslik: 'Kullanıcı Sorgu Listesi', ikon: 'search', aciklama: 'Kayıtlı sorgular; satıra tıklayınca ilgili ekran açılır.', araIpucu: 'Sorgu ya da ekran ara', dugme: [{ id: 'guncelle', ad: 'Uyumsoft’tan Güncelle', ikon: 'refresh' }],
    veri: () => O.read(SKEY, SORGU), kolon: [{ k: 'ekran', ad: 'Ekran Kodu', w: 160, sec: true }, { k: 'ad', ad: 'Sorgu Adı', w: 300 }, { k: 'acik', ad: 'Açıklama', w: 400 }], ac: (r) => { location.href = r.yol; },
    islem: { guncelle: (ctx) => { const l = O.read(SKEY, SORGU), y = YENI.filter((x) => !l.some((s) => s.id === x.id)); if (!y.length) return toast('Sorgular güncel'); O.write(SKEY, [...l, ...y]); ctx.yenile(); toast(`${y.length} yeni sorgu eklendi`, 'success'); } },
  }));
})();
