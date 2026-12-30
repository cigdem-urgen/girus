/* =========================================================
   girus · Cari İzleme alt ekranları
   Detay panelindeki butonlar (Hesap Hareket, Hesap Özeti, Stok Ekstre…)
   aynı sayfada, seçili carinin raporu olarak açılır.
   Adres: #/hareket/120%201%20001  — tarayıcının geri tuşu listeye döner.
   Veriler fatura, sipariş, irsaliye ve finans kayıtlarından üretilir.
   ========================================================= */
(() => {
  const A = window.CariApp;
  if (!A) return;
  const { cariOf, money, fmtMoney, esc, norm, toast } = A;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fmtQty = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtRate = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  const fmtDate = (iso) => { if (!iso) return ''; const [y, m, d] = iso.split('-'); return `${d}.${m}.${y}`; };
  const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const TODAY = window.ORTAK.today(), YEAR_START = TODAY.slice(0, 4) + '-01-01';
  const N = window.FINANS, T = window.TANIM, I = window.IRSALIYE, FT = window.FATURA, S = window.STOK, r2 = window.ORTAK.round2;
  const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

  /* ---------- Veriler: seçili carinin gerçek kayıtlarından üretilir ---------- */
  const seriOf = (no) => /^(\D*)(.*)$/.exec(no) || ['', '', no];
  const HAREKET = (kod) => N.cariHareket(kod).map((h) => { const [, seri, sira] = seriOf(h.no); return { tarih: h.tarih, no: h.no, seri: seri.replace(/-$/, ''), sira: /^\d{4}0/.test(sira) ? +sira.slice(4) : sira, kaynak: h.kaynak, fis: h.tip || h.kaynak, islem: h.borc ? 'Borç' : 'Alacak', acik: h.acik, para: h.para, bpb: h.db || h.da, borc: h.borc, alacak: h.alacak, vade: h.vade }; });
  const GENEL_BAKIYE = (kod) => { const m = {}, k = N.risk(kod); N.cariHareket(kod).forEach((h) => { const x = (m[h.para] = m[h.para] || { para: h.para, bpbBorc: 0, bpbAlacak: 0, ypbBorc: 0, ypbAlacak: 0 }); x.bpbBorc += h.db; x.bpbAlacak += h.da; x.ypbBorc += h.borc; x.ypbAlacak += h.alacak; }); return Object.values(m).map((x, i) => ({ ...x, bpbBakiye: r2(x.bpbBorc - x.bpbAlacak), ypbBakiye: r2(x.ypbBorc - x.ypbAlacak), kur: x.para === 'TRY' ? 1 : r2(x.ypbBorc + x.ypbAlacak) / (r2(x.bpbBorc + x.bpbAlacak) || 1), irsaliye: i ? 0 : k.irs, siparis: i ? 0 : k.sip, ciroCek: i ? 0 : k.ciro, sahsiCek: i ? 0 : k.sahsi })); };
  const OZET = (kod) => { const h = N.cariHareket(kod), F0 = FT.load().filter((r) => r.cari === kod && !['İptal', 'Taslak'].includes(r.durum)); let genel = 0; return [...new Set(h.map((x) => x.tarih.slice(0, 7)))].sort().map((d) => { const l = h.filter((x) => x.tarih.startsWith(d)), borc = r2(l.reduce((s, x) => s + x.borc, 0)), alacak = r2(l.reduce((s, x) => s + x.alacak, 0)), c = (t) => r2(F0.filter((r) => r.tarih.startsWith(d) && !FT.iade(r.hareket) && FT.tipOf(r.hareket) === t).reduce((s, r) => s + FT.net(r) * (r.kur || 1), 0)), iad = (t) => r2(F0.filter((r) => r.tarih.startsWith(d) && FT.iade(r.hareket) && FT.tipOf(r.hareket) === t).reduce((s, r) => s - FT.net(r) * (r.kur || 1), 0)); genel = r2(genel + borc - alacak); return { yil: +d.slice(0, 4), ay: AY[+d.slice(5) - 1], borc, alacak, bakiye: r2(borc - alacak), genel, ciroAlis: c('Alış'), ciroSatis: c('Satış'), iadeAlis: iad('Alış'), iadeSatis: iad('Satış') }; }); };
  const STOK = (kod) => FT.load().filter((r) => r.cari === kod && r.durum !== 'İptal').sort((a, b) => a.tarih.localeCompare(b.tarih)).flatMap((r) => r.lines.filter((l) => !l.muh).map((l) => ({ tarih: r.tarih, no: r.no, hareket: r.hareket, as: FT.tipOf(r.hareket), depo: l.depot, kod: l.code, ad: l.name, manuel: '', uretici: '', birim: l.unit, miktar: l.qty, fiyat: '' })));
  const SEVK = (kod) => { const c = T.load('cari').find((x) => x.kod === kod); return c && (c.adres || c.il) ? [{ tip: 'MERKEZ', varsayilan: true, adres: [c.adres], ulke: c.ulke, il: c.il, ilce: '', tel1: c.tel, tel2: '', fax: '', fax2: '', cep: '', acik: c.acik }] : []; };
  const belgeS = (D) => (kod) => (D ? D.load() : []).filter((r) => r.cari === kod).sort((a, b) => b.tarih.localeCompare(a.tarih)).flatMap((r) => r.lines.map((l) => ({ tarih: r.tarih, no: r.no, durum: r.durum === 'Açık' && !l.kapali ? 'Açık' : 'Kapalı', onay: r.onay || 'Onaylandı', hareket: r.hareket, stokKod: l.code, stokAd: l.name, teslim: r.teslim || '', miktar: l.qty, sevk: l.sevk || 0, fiyat: '', para: r.para, istek: r.teslim || '', ref: r.karsiNo || '' })));
  const belgeT = (D) => (kod) => { const m = {}; (D ? D.load() : []).filter((r) => r.cari === kod && r.durum === 'Açık').forEach((r) => { const k = r.kur || 1, x = (m[r.para] = m[r.para] || { para: r.para, t: 0, i: 0, kln: 0, k }); const h = D.hesap(r); x.t += h.brut; x.i += r2(h.isk + h.alt); x.v = (x.v || 0) + h.kdv; x.kln += D.kalanTutar(r); }); return Object.values(m).map((x) => { const kdv = x.v; return { para: x.para, bpbToplam: r2(x.t), ypbToplam: r2(x.t * x.k), bpbIsk: r2(x.i), ypbIsk: r2(x.i * x.k), bpbKdv: r2(kdv), ypbKdv: r2(kdv * x.k), bpbKalan: r2(x.kln), ypbKalan: r2(x.kln * x.k) }; }); };
  const AKTIVITE = (kod) => T.load('aktivite').filter((a) => a.cari === kod).map((a) => ({ tarih: a.tarih, ad: T.ad('aktiviteTur', a.tur), konu: a.konu, goren: T.ad('temsilci', a.temsilci), gorulen: '', dahili: a.sonuc, musteri: '', mail: false, dosya: '' }));
  const IRSALIYE = (kod) => { const f = FT.load(); return I.load().filter((r) => r.cari === kod).sort((a, b) => b.tarih.localeCompare(a.tarih)).map((r) => { const x = f.find((y) => y.irs === r.no && y.durum !== 'İptal'), t = r2(I.total(r)); return { tarih: r.tarih, no: r.no, as: r.hareket === 'IRS-201' ? 'Alış' : 'Satış', durum: r.durum === 'İrsaliye' ? 'Açık' : 'Kapalı', vade: x ? x.vadeGun : 0, vadeTarih: x ? x.vade : '', tutar: t, para: r.para, kur: r.kur || 1, miktar: r.lines.reduce((s, l) => s + l.qty, 0), ypb: r2(t * (r.kur || 1)), kaynak: x ? x.no : '' }; }); };
  const only = (kod, uret) => uret(kod);
  // Tutarla ağırlıklı ortalama vade
  const ortVade = (l, k) => { const g = l.filter((x) => x[k] && (x.vade || x.tarih)), t = g.reduce((s, x) => s + x[k], 0); return t ? new Date(g.reduce((s, x) => s + new Date((x.vade || x.tarih) + 'T12:00:00').getTime() * x[k], 0) / t).toISOString().slice(0, 10) : ''; };
  const RISK_GRUPLARI = [...T.ops('riskGrup').map((g) => ({ kod: g.v, ad: g.n, match: (c) => c.kart.riskGrup === g.v })), ...T.ops('cariGrup').map((g) => ({ kod: g.v, ad: g.n, match: (c) => c.kart.grup === g.v }))];
  const grupOf = (c) => RISK_GRUPLARI.find((g) => g.match(c));

  /* ---------- Ekran tanımları ---------- */
  // Alan tipleri: lookup (sarı, sadece listeden), readonly, text, date, range (iki tarih), select, switch, seg
  const F = {
    cari: { id: 'cari', label: 'Cari Kodu', type: 'lookup', req: true, list: 'cari', value: (c) => c.kod, name: (c) => c.ad },
    cariRO: { id: 'cari', label: 'Cari Kodu', type: 'readonly', value: (c) => c.kod, name: (c) => c.ad },
    firma: { id: 'firma', label: 'Firma Kodu', type: 'lookup', req: true, value: (c) => c.firma, name: () => 'ZD TEST FİRMASI' },
    firmaRO: { id: 'firma', label: 'Firma', type: 'readonly', value: (c) => c.firma },
    isyeri: { id: 'isyeri', label: 'İşyeri Kodu', type: 'lookup', value: () => '' },
    bagli: { id: 'bagli', label: 'Bağlı Olduğu Cari', type: 'text', value: () => '' },
    tarih: { id: 'tarih', label: 'Başlangıç / Bitiş', type: 'range', value: () => [YEAR_START, TODAY] },
    durum: { id: 'durum', label: 'Durum', type: 'seg', opts: ['Hepsi', 'Açık', 'Kapalı'], value: () => 'Hepsi' },
    devir: { id: 'devir', label: 'Devir Gelsin', type: 'switch', value: () => false },
  };
  const MONEY_TOTAL_COLS = [
    { k: 'para', t: 'Belge Para Birimi', w: 130 },
    { k: 'bpbToplam', t: 'BPB Toplam', fmt: 'money' }, { k: 'ypbToplam', t: 'YPB Toplam', fmt: 'money' },
    { k: 'bpbIsk', t: 'BPB İskonto', fmt: 'money' }, { k: 'ypbIsk', t: 'YPB İskonto', fmt: 'money' },
    { k: 'bpbKdv', t: 'BPB KDV', fmt: 'money' }, { k: 'ypbKdv', t: 'YPB KDV', fmt: 'money' },
    { k: 'bpbKalan', t: 'BPB Kalan Net', fmt: 'money' }, { k: 'ypbKalan', t: 'YPB Kalan Net', fmt: 'money', strong: true },
  ];
  const durumFilter = (f) => (r) => !f.durum || f.durum === 'Hepsi' || r.durum === f.durum;
  const inRange = (f, key) => (r) => !f.tarih || ((!f.tarih[0] || r[key] >= f.tarih[0]) && (!f.tarih[1] || r[key] <= f.tarih[1]));
  const BADGE = { 'Açık': 'blue', 'Kapalı': 'gray', 'Onaylandı': 'green', 'Onay bekliyor': 'amber', 'Satış': 'blue', 'Alış': 'gray', 'Borç': 'red', 'Alacak': 'green' };

  const siparisCols = (teklif) => [
    { k: 'tarih', t: 'Belge Tarihi', fmt: 'date', w: 110 },
    { k: 'no', t: 'Belge No', w: 160 },
    { k: 'durum', t: teklif ? 'Teklif Durumu' : 'Sipariş Durumu', fmt: 'badge', w: 130 },
    { k: 'onay', t: 'Onay Durumu', fmt: 'badge', w: 140 },
    { k: 'hareket', t: 'Hareket Kodu', w: 110 },
    { k: 'stokKod', t: 'Stok Kodu', w: 110 },
    { k: 'stokAd', t: 'Stok Adı', w: 190 },
    { k: 'teslim', t: 'Teslim Tarihi', fmt: 'date', w: 110 },
    { k: 'miktar', t: teklif ? 'Teklif Miktarı' : 'Sipariş Miktarı', fmt: 'qty', w: 120 },
    ...(teklif
      ? [{ k: 'sevk', t: 'Sevk Miktarı', fmt: 'qty', w: 110 }, { k: 'fiyat', t: 'Fiyat Liste Kodu', w: 130 }, { k: 'para', t: 'Para Br.', w: 80 }]
      : [{ k: 'istek', t: 'Müşteri İstek Tarihi', fmt: 'date', w: 150 }, { k: 'ref', t: 'Müşteri Referans Kodu', w: 170 }]),
  ];
  const siparisScreen = (title, teklif, rows, totals, emptyText) => ({
    title,
    filters: [F.cariRO, F.bagli, F.isyeri, F.tarih, F.durum],
    sections: [
      { type: 'table', title: teklif ? 'Teklif Satırları' : 'Sipariş Satırları', search: true, cols: siparisCols(teklif),
        rows: (c, f) => only(c.kod, rows).filter(durumFilter(f)).filter(inRange(f, 'tarih')), empty: emptyText },
      { type: 'table', title: 'Toplam', subtitle: 'Açık belgeler, para birimine göre', cols: MONEY_TOTAL_COLS, rows: (c) => only(c.kod, totals), compact: true },
    ],
  });

  const SCREENS = {
    hareket: {
      title: 'Hesap Hareket',
      filters: [F.isyeri, F.cari, F.bagli,
        { id: 'bagliBazinda', label: 'Bağlı cari bazında gelsin', type: 'switch', value: () => false },
        { id: 'entegrasyon', label: 'Seçimli Entegrasyon', type: 'lookup', value: () => '' },
        { id: 'donem', label: 'Dönem Başlangıcı', type: 'select', opts: ['', String(TODAY.slice(0, 4) - 1), TODAY.slice(0, 4)], value: () => TODAY.slice(0, 4) },
        F.devir, F.tarih,
        { id: 'ozel1', label: 'Detay Özel Kod 1', type: 'lookup', value: () => '' },
        { id: 'ozel2', label: 'Detay Özel Kod 2', type: 'lookup', value: () => '' }],
      sections: [
        { type: 'stats', items: (c, f) => {
          const rows = only(c.kod, HAREKET).filter(inRange(f, 'tarih'));
          const b = rows.reduce((s, r) => s + r.borc, 0), a = rows.reduce((s, r) => s + r.alacak, 0);
          const has = rows.length > 0;
          return [
            { l: 'Yerel Para Genel Borç', v: money(b), tone: 'red' },
            { l: 'Yerel Para Genel Alacak', v: money(a), tone: 'green' },
            { l: 'Yerel Para Genel Bakiye', v: money(Math.abs(b - a)), sub: b - a > 0 ? 'Borç bakiyesi' : b - a < 0 ? 'Alacak bakiyesi' : 'Dengede', strong: true },
            { l: 'Ortalama Vade', v: has ? fmtDate(ortVade(rows, 'borc') || ortVade(rows, 'alacak')) : '—', sub: has ? `Borç ${fmtDate(ortVade(rows, 'borc')) || '—'} · Alacak ${fmtDate(ortVade(rows, 'alacak')) || '—'}` : '' },
          ];
        } },
        { type: 'table', title: 'Hareketler', search: true, running: true,
          cols: [
            { k: 'tarih', t: 'Belge Tarihi', fmt: 'date', w: 110 },
            { k: 'no', t: 'Belge No', w: 160 },
            { k: 'seriSira', t: 'Seri / Sıra', w: 100 },
            { k: 'kaynak', t: 'Kaynak Yeri', w: 100 },
            { k: 'fis', t: 'Fiş Tipi', w: 130 },
            { k: 'islem', t: 'İşlem Tipi', fmt: 'badge', w: 100 },
            { k: 'acik', t: 'Açıklama', w: 200 },
            { k: 'para', t: 'Para', w: 70 },
            { k: 'bpb', t: 'Belge Para Tutarı', fmt: 'money', w: 140 },
            { k: 'borc', t: 'Borç', fmt: 'money', w: 140 },
            { k: 'alacak', t: 'Alacak', fmt: 'money', w: 130 },
            { k: 'bakiye', t: 'Bakiye', fmt: 'money', w: 150, strong: true },
          ],
          total: ['borc', 'alacak'],
          rows: (c, f) => {
            let run = 0;
            return only(c.kod, HAREKET).filter(inRange(f, 'tarih')).map((r) => ({ ...r, seriSira: `${r.seri} / ${r.sira}`, bakiye: (run += r.borc - r.alacak) }));
          },
          empty: 'Bu tarih aralığında hareket yok.' },
        { type: 'table', title: 'Genel Bakiye', subtitle: 'Para birimine göre', compact: true,
          cols: [
            { k: 'para', t: 'Belge Para Birimi', w: 130 },
            { k: 'bpbBorc', t: 'BPB Borç', fmt: 'money' }, { k: 'bpbAlacak', t: 'BPB Alacak', fmt: 'money' }, { k: 'bpbBakiye', t: 'BPB Bakiye', fmt: 'money' },
            { k: 'ypbBorc', t: 'YPB Borç', fmt: 'money' }, { k: 'ypbAlacak', t: 'YPB Alacak', fmt: 'money' }, { k: 'ypbBakiye', t: 'YPB Bakiye', fmt: 'money', strong: true },
            { k: 'kur', t: 'Ortalama Kur', fmt: 'rate' },
            { k: 'irsaliye', t: 'Satış İrsaliye', fmt: 'money' }, { k: 'siparis', t: 'Satış Sipariş', fmt: 'money' },
            { k: 'ciroCek', t: 'Ciro Çek Riski', fmt: 'money' }, { k: 'sahsiCek', t: 'Şahsi Çek Riski', fmt: 'money' },
          ],
          total: ['ypbBorc', 'ypbAlacak', 'ypbBakiye', 'irsaliye', 'siparis'],
          rows: (c) => only(c.kod, GENEL_BAKIYE) },
      ],
    },

    ozet: {
      title: 'Hesap Özeti',
      filters: [F.cariRO, F.firmaRO, F.isyeri,
        { id: 'yil', label: 'Yıl', type: 'select', opts: [String(TODAY.slice(0, 4) - 1), TODAY.slice(0, 4)], value: () => TODAY.slice(0, 4) },
        { id: 'donemAy', label: 'Dönem Baş. / Bit.', type: 'select', opts: ['Ocak - Aralık', 'Ocak - Haziran', 'Temmuz - Aralık'], value: () => 'Ocak - Aralık' },
        F.devir],
      sections: [
        { type: 'table', title: 'Aylık Özet', cols: [
            { k: 'yil', t: 'Yıl', w: 70 }, { k: 'ay', t: 'Ay', w: 100 },
            { k: 'borc', t: 'YPB Borç', fmt: 'money' }, { k: 'alacak', t: 'YPB Alacak', fmt: 'money' },
            { k: 'bakiye', t: 'YPB Bakiye', fmt: 'money' }, { k: 'genel', t: 'Genel Bakiye', fmt: 'money', strong: true },
            { k: 'ciroAlis', t: 'Ciro Alış Fatura (KDV’siz)', fmt: 'money', w: 180 }, { k: 'ciroSatis', t: 'Ciro Satış Fatura (KDV’siz)', fmt: 'money', w: 190 },
            { k: 'iadeAlis', t: 'Ciro İade Alış (KDV’siz)', fmt: 'money', w: 170 }, { k: 'iadeSatis', t: 'Ciro İade Satış (KDV’siz)', fmt: 'money', w: 180 },
          ],
          total: ['borc', 'alacak', 'bakiye', 'ciroAlis', 'ciroSatis', 'iadeAlis', 'iadeSatis'],
          rows: (c, f) => {
            const half = { 'Ocak - Haziran': ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran'] }[f.donemAy];
            return only(c.kod, OZET).filter((r) => String(r.yil) === f.yil && (f.donemAy === 'Ocak - Aralık' || (half ? half.includes(r.ay) : !['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran'].includes(r.ay))));
          },
          empty: 'Bu yıl ve dönem için hareket yok.' },
      ],
    },

    stok: {
      title: 'Stok Ekstre',
      filters: [F.cari, F.firma, F.isyeri, F.tarih,
        { id: 'as', label: 'Alış / Satış', type: 'seg', opts: ['Hepsi', 'Alış', 'Satış'], value: () => 'Hepsi' }],
      sections: [
        { type: 'table', title: 'Stok Hareketleri', search: true,
          group: [{ k: 'ad', t: 'Stok' }, { k: 'no', t: 'Fatura' }, { k: 'as', t: 'Alış / Satış' }],
          cols: [
            { k: 'tarih', t: 'Fatura Tarihi', fmt: 'date', w: 110 },
            { k: 'no', t: 'Fatura No', w: 160 },
            { k: 'hareket', t: 'Hareket Kodu', w: 110 },
            { k: 'as', t: 'Alış / Satış', fmt: 'badge', w: 110 },
            { k: 'depo', t: 'İşyeri Depo Kodu', w: 130 },
            { k: 'kod', t: 'Stok Kodu', w: 110 },
            { k: 'ad', t: 'Stok Adı', w: 200, sub: 'manuel' },
            { k: 'uretici', t: 'Üretici Kodu', w: 110 },
            { k: 'birim', t: 'Birim', w: 80 },
            { k: 'miktar', t: 'Miktar', fmt: 'qty', w: 100, strong: true },
            { k: 'fiyat', t: 'Fiyat Liste Kodu', w: 130 },
          ],
          rows: (c, f) => only(c.kod, STOK).filter(inRange(f, 'tarih')).filter((r) => f.as === 'Hepsi' || r.as === f.as),
          empty: 'Bu aralıkta stok hareketi yok.' },
      ],
    },

    sevk: {
      title: 'Sevk Adres',
      filters: [],
      sections: [
        { type: 'table', title: 'Sevk Adresleri', cols: [
            { k: 'tip', t: 'Adres Tipi Kodu', w: 130 },
            { k: 'varsayilanTxt', t: 'Varsayılan', fmt: 'badge', w: 110 },
            { k: 'adresTxt', t: 'Adres', w: 360 },
            { k: 'ilce', t: 'İlçe', w: 110 }, { k: 'il', t: 'İl', w: 100 }, { k: 'ulke', t: 'Ülke', w: 90 },
            { k: 'tel1', t: 'Tel 1', w: 130 }, { k: 'tel2', t: 'Tel 2', w: 120 }, { k: 'cep', t: 'Cep Tel', w: 130 },
            { k: 'fax', t: 'Fax', w: 130 }, { k: 'fax2', t: 'Fax 2', w: 110 },
            { k: 'acik', t: 'Açıklama', w: 200 },
          ],
          rows: (c) => only(c.kod, SEVK).map((r) => ({ ...r, varsayilanTxt: r.varsayilan ? 'Varsayılan' : '', adresTxt: r.adres.filter(Boolean).join(', ') })),
          empty: 'Bu cari için sevk adresi tanımlı değil.' },
      ],
    },

    risk: {
      title: 'Hesap / Risk',
      runLabel: 'Hesapla',
      filters: [F.cari, F.firma, F.isyeri,
        { id: 'tarihTek', label: 'Tarih', type: 'date', value: () => TODAY },
        { id: 'para', label: 'Para Birimi', type: 'select', opts: ['', 'TRY', 'USD', 'EUR'], value: () => '' },
        { id: 'riskGrup', label: 'Risk Grubu', type: 'readonly', value: (c) => grupOf(c)?.kod || '' },
        { id: 'riskGruba', label: 'Riski gruba göre hesapla', type: 'switch', value: () => true }],
      tabs: ['Risk Durumu', 'Yaşlandırma', 'Keşideci Riski', 'Risk Parametreleri'],
      sections: [{ type: 'risk' }],
    },

    'siparis-satis': siparisScreen('Satış Sipariş', false, belgeS(window.SIPARIS), belgeT(window.SIPARIS), 'Bu filtrelerle satış siparişi yok.'),
    'siparis-alis': siparisScreen('Alış Sipariş', false, belgeS(window.ALISSIPARIS), belgeT(window.ALISSIPARIS), 'Bu cari için alış siparişi yok.'),
    'teklif-satis': siparisScreen('Satış Teklif', true, belgeS(window.SATISTEKLIF), belgeT(window.SATISTEKLIF), 'Bu filtrelerle satış teklifi yok.'),
    'teklif-alis': siparisScreen('Alış Teklif', true, belgeS(window.ALISTEKLIF), belgeT(window.ALISTEKLIF), 'Bu cari için alış teklifi yok.'),

    aktivite: {
      title: 'Aktivite',
      filters: [],
      sections: [
        { type: 'table', title: 'Aktiviteler', search: true, cols: [
            { k: 'tarih', t: 'Aktivite Tarihi', fmt: 'date', w: 120 },
            { k: 'ad', t: 'Aktivite Adı', w: 180 },
            { k: 'konu', t: 'Konu', w: 180 },
            { k: 'goren', t: 'Görüşen Kişi', w: 140 },
            { k: 'gorulen', t: 'Görüşülen Kişi', w: 140 },
            { k: 'dahili', t: 'Dahili Açıklama', w: 260 },
            { k: 'musteri', t: 'Müşteri Açıklaması', w: 200 },
            { k: 'mail', t: 'E-posta Gönderildi', fmt: 'check', w: 140 },
            { k: 'dosya', t: 'Dosya', w: 90 },
          ],
          rows: (c) => only(c.kod, AKTIVITE),
          empty: 'Bu cari için aktivite kaydı yok.' },
      ],
    },

    riskgrup: {
      title: 'Risk Grup',
      filters: [
        { id: 'grup', label: 'Cari Risk Grubu', type: 'select', req: true, opts: ['', ...RISK_GRUPLARI.map((g) => g.kod)], labels: { '': 'Seçin', ...Object.fromEntries(RISK_GRUPLARI.map((g) => [g.kod, `${g.kod} · ${g.ad}`])) }, value: (c) => grupOf(c)?.kod || '' },
        { id: 'donem', label: 'Dönem Başlangıcı', type: 'select', opts: ['', String(TODAY.slice(0, 4) - 1), TODAY.slice(0, 4)], value: () => TODAY.slice(0, 4) }],
      sections: [
        { type: 'stats', items: (c, f) => {
          const rows = riskGrupRows(f);
          const b = rows.reduce((s, r) => s + r.borc, 0), a = rows.reduce((s, r) => s + r.alacak, 0), net = b - a;
          return [
            { l: 'Gruptaki cari', v: String(rows.length) },
            { l: 'Toplam YPB Borç', v: money(b), tone: 'red' },
            { l: 'Toplam YPB Alacak', v: money(a), tone: 'green' },
            { l: 'Toplam YPB Bakiye', v: money(Math.abs(net)), sub: net > 0 ? 'Borç' : net < 0 ? 'Alacak' : 'Dengede', strong: true },
          ];
        } },
        { type: 'table', title: 'Gruptaki Cariler', search: true, highlight: true, cols: [
            { k: 'kod', t: 'Cari Kodu', w: 120 }, { k: 'ad', t: 'Cari Adı', w: 220 },
            { k: 'borc', t: 'YPB Borç', fmt: 'money' }, { k: 'alacak', t: 'YPB Alacak', fmt: 'money' },
            { k: 'tip', t: 'Bakiye Tipi', fmt: 'badge', w: 110 }, { k: 'bakiye', t: 'YPB Bakiye', fmt: 'money', strong: true },
          ],
          total: ['borc', 'alacak'],
          rows: (c, f) => riskGrupRows(f),
          empty: 'Bir risk grubu seçin.' },
      ],
    },

    irsaliye: {
      title: 'İrsaliyeler',
      filters: [F.firma, { ...F.isyeri, value: () => 'ZDTEST', name: () => 'ZD TEST FİRMASI' }, F.cari],
      sections: [
        { type: 'table', title: 'İrsaliyeler', search: true, cols: [
            { k: 'tarih', t: 'Belge Tarihi', fmt: 'date', w: 110 },
            { k: 'no', t: 'Belge No', w: 160 },
            { k: 'as', t: 'Alış / Satış', fmt: 'badge', w: 110 },
            { k: 'durum', t: 'Fatura Durumu', fmt: 'badge', w: 120 },
            { k: 'vade', t: 'Vade Gün', fmt: 'int', w: 90 },
            { k: 'vadeTarih', t: 'Vade Tarihi', fmt: 'date', w: 110 },
            { k: 'tutar', t: 'Belge Para Tutarı', fmt: 'money', w: 140 },
            { k: 'para', t: 'Para Birimi', w: 100 },
            { k: 'kur', t: 'Kur', fmt: 'rate', w: 100 },
            { k: 'miktar', t: 'Miktar', fmt: 'qty', w: 100 },
            { k: 'ypb', t: 'Yerel Para Tutarı', fmt: 'money', w: 140, strong: true },
            { k: 'kaynak', t: 'Kaynak Belge', w: 140 },
          ],
          total: ['tutar', 'miktar', 'ypb'],
          rows: (c) => only(c.kod, IRSALIYE),
          empty: 'Bu cari için irsaliye yok.' },
      ],
    },
  };
  function riskGrupRows(f) {
    const g = RISK_GRUPLARI.find((x) => x.kod === f.grup);
    if (!g) return [];
    return A.CARILER.filter((c) => c.aktif && g.match(c)).map((c) => ({
      kod: c.kod, ad: c.ad,
      borc: c.bakiye > 0 ? c.bakiye : 0, alacak: c.bakiye < 0 ? -c.bakiye : 0,
      tip: c.bakiye > 0 ? 'Borç' : c.bakiye < 0 ? 'Alacak' : '', bakiye: Math.abs(c.bakiye),
    }));
  }
  const NAME2KEY = {
    'Hesap Hareket': 'hareket', 'Hesap Özeti': 'ozet', 'Hesap / Risk': 'risk', 'Risk Grup': 'riskgrup',
    'Satış Sipariş': 'siparis-satis', 'Alış Sipariş': 'siparis-alis', 'Satış Teklif': 'teklif-satis', 'Alış Teklif': 'teklif-alis',
    'Stok Ekstre': 'stok', 'Sevk Adres': 'sevk', 'İrsaliyeler': 'irsaliye', 'Aktivite': 'aktivite',
  };

  /* ---------- Görünüm ---------- */
  const listView = $('#listView'), view = $('#reportView');
  const cur = { key: null, kod: null, f: {}, tab: 0, q: {}, sort: {}, group: {} };

  function fieldHtml(fd, c) {
    const v = fd.value(c);
    const name = fd.name ? fd.name(c) : '';
    const req = fd.req ? ' is-required' : '';
    const lab = `<label class="form__label${req}" for="rf-${fd.id}">${esc(fd.label)}</label>`;
    let ctrl;
    switch (fd.type) {
      case 'lookup':
        ctrl = `<div class="form__fields${name !== undefined && fd.name ? '' : ' form__fields--half'}">
          <div class="input-group"><input class="input${fd.req ? ' req' : ''}" id="rf-${fd.id}" data-rf="${fd.id}" value="${esc(v)}" autocomplete="off"><button type="button" class="input-group__btn" data-rf-list="${fd.list || fd.id}" aria-label="${esc(fd.label)} listesini aç"><svg class="ic ic--sm"><use href="#i-more"/></svg></button></div>
          ${fd.name ? `<input class="input" value="${esc(name)}" readonly tabindex="-1" aria-label="${esc(fd.label)} adı" data-rf-name="${fd.id}">` : ''}</div>`;
        break;
      case 'readonly':
        ctrl = `<div class="form__fields${fd.name ? '' : ' form__fields--half'}"><input class="input" id="rf-${fd.id}" data-rf="${fd.id}" value="${esc(v)}" readonly>${fd.name ? `<input class="input" value="${esc(name)}" readonly tabindex="-1" aria-label="${esc(fd.label)} adı">` : ''}</div>`;
        break;
      case 'range':
        ctrl = `<div class="form__fields"><input class="input" type="date" id="rf-${fd.id}" data-rf="${fd.id}" data-i="0" value="${v[0]}" aria-label="Başlangıç tarihi"><input class="input" type="date" data-rf="${fd.id}" data-i="1" value="${v[1]}" aria-label="Bitiş tarihi"></div>`;
        break;
      case 'date':
        ctrl = `<div class="form__fields form__fields--half"><input class="input" type="date" id="rf-${fd.id}" data-rf="${fd.id}" value="${v}"></div>`;
        break;
      case 'select':
        ctrl = `<div class="form__fields form__fields--half"><div class="select"><select id="rf-${fd.id}" data-rf="${fd.id}">${fd.opts.map((o) => `<option value="${esc(o)}"${o === v ? ' selected' : ''}>${esc(fd.labels ? fd.labels[o] : o || 'Seçin')}</option>`).join('')}</select></div></div>`;
        break;
      case 'seg':
        return `<div class="frow"><span class="form__label" id="rf-${fd.id}-l">${esc(fd.label)}</span><div><div class="seg" role="radiogroup" aria-labelledby="rf-${fd.id}-l">${fd.opts.map((o) => `<button type="button" role="radio" aria-checked="${o === v}" data-rf-seg="${fd.id}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div></div></div>`;
      case 'switch':
        return `<div class="frow frow--switch"><span></span><div class="form__switch"><label class="switch"><input type="checkbox" data-rf="${fd.id}"${v ? ' checked' : ''}><span class="switch__track" aria-hidden="true"></span><span>${esc(fd.label)}</span></label></div></div>`;
      default:
        ctrl = `<div class="form__fields form__fields--half"><input class="input" id="rf-${fd.id}" data-rf="${fd.id}" value="${esc(v)}"></div>`;
    }
    return `<div class="frow">${lab}${ctrl}</div>`;
  }
  function readFilters(scr, c) {
    const f = {};
    scr.filters.forEach((fd) => {
      if (fd.type === 'range') f[fd.id] = $$(`[data-rf="${fd.id}"]`, view).map((i) => i.value);
      else if (fd.type === 'switch') f[fd.id] = !!$(`[data-rf="${fd.id}"]`, view)?.checked;
      else if (fd.type === 'seg') f[fd.id] = $(`[data-rf-seg="${fd.id}"][aria-checked="true"]`, view)?.dataset.v || fd.value(c);
      else f[fd.id] = $(`[data-rf="${fd.id}"]`, view)?.value ?? fd.value(c);
    });
    return f;
  }
  function defaults(scr, c) {
    const f = {};
    scr.filters.forEach((fd) => (f[fd.id] = fd.value(c)));
    return f;
  }

  function show(key, kod) {
    const scr = SCREENS[key], c = cariOf(kod);
    if (!scr || !c) return showList();
    const changed = cur.key !== key || cur.kod !== kod;
    if (changed) { cur.key = key; cur.kod = kod; cur.tab = 0; cur.q = {}; cur.sort = {}; cur.group = {}; cur.f = defaults(scr, c); }
    A.closeDrawer();
    listView.hidden = true;
    view.hidden = false;
    document.title = `${scr.title} · ${c.ad} · girus`;
    setCrumb(scr.title);

    const navItems = A.ACTIONS.map((g) => g.items.map((n) => {
      const k = NAME2KEY[n];
      return `<a href="#/${k}/${encodeURIComponent(kod)}" class="rep-nav__item${k === key ? ' is-active' : ''}"${k === key ? ' aria-current="page"' : ''}>${esc(n)}</a>`;
    }).join('')).join('<span class="rep-nav__sep" aria-hidden="true"></span>');

    view.innerHTML = `
      <div class="page-head rep-head">
        <div class="page-head__title">
          <a class="btn btn--icon" href="#" data-rep-back aria-label="Cari İzleme listesine dön" title="Cari İzleme"><svg class="ic"><use href="#i-chevron-left"/></svg></a>
          <div>
            <h1>${esc(scr.title)}</h1>
            <p><b>${esc(c.kod)}</b> · ${esc(c.ad)}${c.kara ? ' · <span class="cari-badge cari-badge--red"><svg class="ic ic--xs"><use href="#i-alert"/></svg>Kara liste</span>' : ''}</p>
          </div>
        </div>
        <div class="page-head__actions">
          <button class="btn" type="button" data-rep-export><svg class="ic"><use href="#i-download"/></svg>Excel'e Aktar</button>
        </div>
      </div>
      <nav class="rep-nav" aria-label="${esc(c.ad)} ekranları">${navItems}</nav>
      ${scr.filters.length ? `
      <section class="card rep-filters" aria-label="Filtreler">
        <div class="rep-filters__grid">${scr.filters.map((fd) => fieldHtml(fd, c)).join('')}</div>
        <div class="rep-filters__foot">
          <button class="btn btn--sm" type="button" data-rep-reset>Varsayılana dön</button>
          <button class="btn btn--blue" type="button" data-rep-run><svg class="ic"><use href="#i-${scr.runLabel ? 'calc' : 'search'}"/></svg>${scr.runLabel || 'Listele'}</button>
        </div>
      </section>` : ''}
      ${scr.tabs ? `<div class="tabs rep-tabs" role="tablist">${scr.tabs.map((t, i) => `<button class="tab${i === cur.tab ? ' is-active' : ''}" role="tab" aria-selected="${i === cur.tab}" data-rep-tab="${i}">${esc(t)}</button>`).join('')}</div>` : ''}
      <div class="rep-body" id="repBody"></div>`;
    // Önceki filtre değerlerini geri yaz
    scr.filters.forEach((fd) => {
      const v = cur.f[fd.id];
      if (fd.type === 'range') $$(`[data-rf="${fd.id}"]`, view).forEach((i, n) => (i.value = v[n]));
      else if (fd.type === 'switch') { const i = $(`[data-rf="${fd.id}"]`, view); if (i) i.checked = !!v; }
      else if (fd.type === 'seg') $$(`[data-rf-seg="${fd.id}"]`, view).forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === v)));
      else { const i = $(`[data-rf="${fd.id}"]`, view); if (i && fd.type !== 'readonly') i.value = v; }
    });
    renderBody();
    if (changed) window.scrollTo(0, 0);
  }

  function setCrumb(title) {
    const bc = $('.breadcrumb');
    if (!bc.dataset.base) bc.dataset.base = bc.innerHTML;
    bc.innerHTML = bc.dataset.base.replace('<span aria-current="page">Cari İzleme</span>',
      title ? `<a href="#" data-rep-back>Cari İzleme</a><svg class="ic ic--xs"><use href="#i-chevron-right"/></svg><span aria-current="page">${esc(title)}</span>` : '<span aria-current="page">Cari İzleme</span>');
  }

  function showList() {
    const back = cur.kod;
    cur.key = null;
    view.hidden = true;
    view.innerHTML = '';
    listView.hidden = false;
    document.title = 'Cari İzleme · girus';
    setCrumb('');
    if (back && cariOf(back)) A.openDrawer(back);
  }

  /* ---------- Bölümler ---------- */
  function cellHtml(col, r) {
    const v = r[col.k];
    if (v === '' || v === null || v === undefined) return '<span class="cari-empty">—</span>';
    switch (col.fmt) {
      case 'money': return fmtMoney(v);
      case 'qty': return fmtQty.format(v);
      case 'rate': return fmtRate.format(v);
      case 'int': return String(v);
      case 'date': return fmtDate(v);
      case 'check': return v ? '<svg class="ic ic--sm rep-check" aria-label="Evet"><use href="#i-check"/></svg>' : '<span class="cari-empty">—</span>';
      case 'badge': return `<span class="rep-badge rep-badge--${BADGE[v] || (v === 'Varsayılan' ? 'blue' : 'gray')}">${esc(v)}</span>`;
      default: return `${esc(v)}${col.sub && r[col.sub] ? `<small>${esc(r[col.sub])}</small>` : ''}`;
    }
  }
  const isNum = (col) => ['money', 'qty', 'rate', 'int'].includes(col.fmt);

  function tableSection(sec, c, i) {
    const id = `${cur.key}-${i}`;
    let rows = sec.rows(c, cur.f);
    const all = rows.length;
    const q = norm(cur.q[id] || '').trim();
    if (q) rows = rows.filter((r) => sec.cols.some((col) => norm(col.fmt === 'date' ? fmtDate(r[col.k]) : r[col.k]).includes(q)));
    const s = cur.sort[id];
    if (s) {
      const col = sec.cols.find((x) => x.k === s.k);
      rows = [...rows].sort((a, b) => (isNum(col) ? (a[s.k] - b[s.k]) : String(a[s.k] ?? '').localeCompare(String(b[s.k] ?? ''), 'tr', { numeric: true })) * s.dir);
    }
    const g = cur.group[id] || '';
    const width = sec.cols.reduce((w, col) => w + (col.w || 130), 0);
    const tr = (r) => `<tr${sec.highlight && r.kod === c.kod ? ' class="is-current"' : ''}>${sec.cols.map((col) => `<td class="${isNum(col) ? 'num' : ''}${col.strong ? ' is-strong' : ''}">${cellHtml(col, r)}</td>`).join('')}</tr>`;
    let bodyRows;
    if (g && rows.length) {
      const groups = new Map();
      rows.forEach((r) => { const k = r[g] || '—'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); });
      const qtyCol = sec.cols.find((col) => col.fmt === 'qty');
      bodyRows = [...groups].map(([k, list]) => `<tr class="rep-group"><td colspan="${sec.cols.length}"><b>${esc(k)}</b><span>${list.length} satır${qtyCol ? ` · ${fmtQty.format(list.reduce((t, r) => t + (r[qtyCol.k] || 0), 0))} ${esc(list[0].birim || '')}` : ''}</span></td></tr>${list.map(tr).join('')}`).join('');
    } else bodyRows = rows.map(tr).join('');

    const totals = sec.total && rows.length ? `<tfoot><tr>${sec.cols.map((col, n) => {
      if (sec.total.includes(col.k)) return `<td class="num">${fmtMoneyOrQty(col, rows.reduce((t, r) => t + (r[col.k] || 0), 0))}</td>`;
      if (sec.running && col.k === 'bakiye') return `<td class="num">${fmtMoney(rows.length ? rows[rows.length - 1].bakiye : 0)}</td>`;
      return n === 0 ? `<td class="rep-total-label">Toplam</td>` : '<td></td>';
    }).join('')}</tr></tfoot>` : '';

    return `
      <section class="card card--table rep-card${sec.compact ? ' rep-card--compact' : ''}">
        <header class="card__head">
          <h2>${esc(sec.title)}<span class="rep-count">${q ? `${rows.length} / ${all}` : all} kayıt</span></h2>
          ${sec.subtitle ? `<span class="card__hint">${esc(sec.subtitle)}</span>` : ''}
        </header>
        ${sec.search || sec.group ? `<div class="toolbar">
          <div class="toolbar__left">${sec.search ? `<label class="search"><svg class="ic ic--sm"><use href="#i-search"/></svg><input type="search" data-rep-q="${id}" value="${esc(cur.q[id] || '')}" placeholder="Bu listede ara…" aria-label="${esc(sec.title)} içinde ara"></label>` : ''}</div>
          <div class="toolbar__right">${sec.group ? `<label class="rep-group-pick">Grupla <span class="select"><select data-rep-group="${id}"><option value="">Gruplama yok</option>${sec.group.map((x) => `<option value="${x.k}"${x.k === g ? ' selected' : ''}>${esc(x.t)}</option>`).join('')}</select></span></label>` : ''}</div>
        </div>` : ''}
        <div class="table-wrap rep-wrap">
          <table class="lines rep-table" style="min-width:${width}px">
            <colgroup>${sec.cols.map((col) => `<col style="width:${col.w || 130}px">`).join('')}</colgroup>
            <thead><tr>${sec.cols.map((col) => `<th class="${isNum(col) ? 'col-num' : ''}" data-rep-sort="${id}" data-k="${col.k}" aria-sort="${s && s.k === col.k ? (s.dir > 0 ? 'ascending' : 'descending') : 'none'}">${esc(col.t)}</th>`).join('')}</tr></thead>
            <tbody>${rows.length ? bodyRows : `<tr class="empty"><td colspan="999"><div class="empty-state"><span class="empty-state__icon"><svg class="ic"><use href="#i-search"/></svg></span><strong>${esc(q ? 'Aramayla eşleşen kayıt yok' : sec.empty || 'Kayıt yok')}</strong>${q ? '' : '<p>Filtreleri değiştirip yeniden listeleyin.</p>'}</div></td></tr>`}</tbody>
            ${totals}
          </table>
        </div>
      </section>`;
  }
  const fmtMoneyOrQty = (col, n) => (col.fmt === 'qty' ? fmtQty.format(n) : fmtMoney(n));

  function statsSection(sec, c) {
    return `<section class="cari-kpis rep-stats">${sec.items(c, cur.f).map((it) => `
      <div class="cari-kpi${it.tone ? ` cari-kpi--${it.tone === 'red' ? 'borc' : 'alacak'}` : ''}${it.strong ? ' rep-stat--strong' : ''}"><span>${esc(it.l)}</span><b>${esc(it.v)}</b>${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</div>`).join('')}</section>`;
  }

  function riskSection(c) {
    if (cur.tab !== 0) {
      const tb = (ad, K, l, bos) => `<section class="card card--table rep-card"><header class="card__head"><h2>${esc(ad)}<span class="rep-count">${l.length} kayıt</span></h2></header>${l.length ? `<div class="table-wrap rep-wrap"><table class="lines rep-table"><thead><tr>${K.map(([t, n]) => `<th class="${n ? 'col-num' : ''}">${esc(t)}</th>`).join('')}</tr></thead><tbody>${l.map((x) => `<tr>${x.map((v, i) => `<td class="${K[i][1] ? 'num' : ''}">${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<div class="empty-state rep-empty"><strong>${esc(bos)}</strong></div>`}</section>`, gf = (v) => Math.round((new Date(v) - new Date(TODAY)) / 864e5);
      if (cur.tab === 1) return tb('Açık belgeler', [['Belge No'], ['İşlem'], ['Tarih'], ['Vade'], ['Gün', 1], ['Açık Tutar (TL)', 1]], N.yaslandir(c.kod).acikB.map((h) => [h.no, h.tip || h.kaynak, fmtDate(h.tarih), fmtDate(h.vade), gf(h.vade) < 0 ? `${-gf(h.vade)} gün geçti` : `${gf(h.vade)} gün kaldı`, fmtMoney(h.k)]), 'Açık belge yok');
      if (cur.tab === 2) { const m = {}; N.CEK.filter((x) => x.giris === c.kod && ['PRT', 'BNK', 'TEM', 'CIR', 'KRS'].includes(N.cek.sonPoz(x).kod)).forEach((x) => { const y = (m[x.borclu] = m[x.borclu] || { n: 0, t: 0, k: 0 }), t = x.tutar * (x.kur || 1); y.n += 1; if (N.cek.sonPoz(x).kod === 'KRS') y.k += t; else y.t += t; }); return tb('Keşideci bazında çek ve senetler', [['Keşideci'], ['Belge', 1], ['Bekleyen (TL)', 1], ['Karşılıksız (TL)', 1], ['Kabul Limiti', 1]], Object.entries(m).map(([ad, x]) => { const kl = T.load('kesideci').find((z) => norm(z.ad) === norm(ad)); return [ad, String(x.n), fmtMoney(x.t), fmtMoney(x.k), kl && kl.limit ? fmtMoney(kl.limit) : 'Sınırsız']; }), 'Bu cariden alınmış bekleyen çek ya da senet yok'); }
      const rl = T.load('riskLimit').filter((x) => x.cari === c.kod); return tb('Risk parametreleri', [['Para'], ['Toplam Limit', 1], ['Açık Hesap', 1], ['Çek/Senet', 1], ['Aşılırsa']], rl.map((x) => [x.para, fmtMoney(x.limit), x.acikLimit ? fmtMoney(x.acikLimit) : '—', x.cekLimit ? fmtMoney(x.cekLimit) : '—', x.davranis]), 'Risk limiti tanımlı değil. Finans Yönetimi > Risk Limit Tanım ekranından ekleyin.');
    }
    const k = N.risk(c.kod), L = k.limit, risk = r2(k.acik + k.cek + k.irs + k.sip), limit = L ? L.top : 0, pct = limit ? Math.min(100, (risk / limit) * 100) : 0, fk = (l, v) => (l ? r2(l - v) : null), hs = HAREKET(c.kod);
    const LIM = [['Açık Hesap', L ? L.acik : 0, k.acik, L ? fk(L.acik, k.acik) : null], ['Çek ve Senet', L ? L.cek : 0, k.cek, L ? fk(L.cek, k.cek) : null], ['Ciro Çek', null, k.ciro, null], ['Şahsi Çek', null, k.sahsi, null], ['Senet', null, k.senet, null], ['Karşılıksız Çek', null, k.kars, null]];
    const FIILI = [['A', 'Hesap Bakiyesi', k.acik], ['B', 'Bekleyen Çek/Senet', k.cek], ['C', 'İrsaliye', k.irs], ['D', 'Sipariş', k.sip]], fiiliTop = risk;
    const gb = GENEL_BAKIYE(c.kod);
    const sum = (k) => gb.reduce((s, r) => s + r[k], 0);
    const cell = (v, neg) => (v === null ? '<span class="cari-empty">—</span>' : `<span class="${neg && v < 0 ? 'is-neg' : ''}">${fmtMoney(v)}</span>`);
    return `
      ${!L ? '<p class="cari-alert rep-alert"><svg class="ic ic--sm"><use href="#i-alert"/></svg>Bu cari için risk limiti tanımlı değil.</p>' : risk > limit ? `<p class="cari-alert rep-alert"><svg class="ic ic--sm"><use href="#i-alert"/></svg>Toplam limit aşıldı: limit ${money(limit)}, risk ${money(risk)}.</p>` : ''}
      <div class="rep-risk">
        <section class="card card--table">
          <header class="card__head"><h2>Limit ve Risk</h2><span class="card__hint">Risk takip parası: TRY</span></header>
          <div class="rep-usage">
            <div class="rep-usage__top"><span>Limit kullanımı</span><b class="${risk > limit ? 'is-neg' : ''}">${limit ? `%${fmtQty.format((risk / limit) * 100)}` : 'Limit yok'}</b></div>
            <div class="rep-usage__bar"><span style="width:${pct}%"></span></div>
          </div>
          <div class="table-wrap rep-wrap">
            <table class="lines rep-table">
              <colgroup><col><col style="width:120px"><col style="width:160px"><col style="width:170px"></colgroup>
              <thead><tr><th>Risk Türü</th><th class="col-num">Limit</th><th class="col-num">Risk</th><th class="col-num">Fark</th></tr></thead>
              <tbody>${LIM.map(([t, l, r, d]) => `<tr><td>${esc(t)}</td><td class="num">${cell(l)}</td><td class="num">${cell(r)}</td><td class="num is-strong">${cell(d, true)}</td></tr>`).join('')}</tbody>
              <tfoot><tr><td class="rep-total-label">Toplam</td><td class="num">${limit ? fmtMoney(limit) : '—'}</td><td class="num">${fmtMoney(risk)}</td><td class="num">${limit ? fmtMoney(limit - risk) : '—'}</td></tr></tfoot>
            </table>
          </div>
        </section>
        <section class="card card--table">
          <header class="card__head"><h2>Fiili Risk</h2><span class="card__hint">Tarih ${fmtDate(cur.f.tarihTek || TODAY)}</span></header>
          <dl class="rep-fiili">
            ${FIILI.map(([h, t, v]) => `<div><dt><i>${h}</i>${esc(t)}</dt><dd>${fmtMoney(v)}</dd></div>`).join('')}
            <div class="rep-fiili__total"><dt>A + B + C + D</dt><dd>${money(fiiliTop)}</dd></div>
          </dl>
        </section>
      </div>
      <section class="card card--table rep-card rep-card--compact">
        <header class="card__head"><h2>Genel Bakiye<span class="rep-count">${gb.length} para birimi</span></h2></header>
        <div class="table-wrap rep-wrap">
          <table class="lines rep-table" style="min-width:1100px">
            <colgroup><col style="width:100px"><col span="6"></colgroup>
            <thead><tr><th>Para</th><th class="col-num">BPB Borç</th><th class="col-num">BPB Alacak</th><th class="col-num">BPB Bakiye</th><th class="col-num">YPB Borç</th><th class="col-num">YPB Alacak</th><th class="col-num">YPB Bakiye</th></tr></thead>
            <tbody>${gb.map((r) => `<tr><td>${r.para}</td><td class="num">${fmtMoney(r.bpbBorc)}</td><td class="num">${fmtMoney(r.bpbAlacak)}</td><td class="num">${fmtMoney(r.bpbBakiye)}</td><td class="num">${fmtMoney(r.ypbBorc)}</td><td class="num">${fmtMoney(r.ypbAlacak)}</td><td class="num is-strong">${fmtMoney(r.ypbBakiye)}</td></tr>`).join('')}</tbody>
            <tfoot>
              <tr><td class="rep-total-label" colspan="4">Toplam</td><td class="num">${fmtMoney(sum('ypbBorc'))}</td><td class="num">${fmtMoney(sum('ypbAlacak'))}</td><td class="num">${fmtMoney(sum('ypbBakiye'))}</td></tr>
              <tr class="rep-sub"><td class="rep-total-label" colspan="4">Ortalama Vade</td><td class="num">${fmtDate(ortVade(hs, 'borc')) || '—'}</td><td class="num">${fmtDate(ortVade(hs, 'alacak')) || '—'}</td><td></td></tr>
            </tfoot>
          </table>
        </div>
      </section>`;
  }

  function renderBody() {
    const scr = SCREENS[cur.key], c = cariOf(cur.kod);
    $('#repBody').innerHTML = scr.sections.map((sec, i) =>
      sec.type === 'table' ? tableSection(sec, c, i) : sec.type === 'stats' ? statsSection(sec, c) : riskSection(c)).join('');
  }

  /* ---------- Yönlendirme ---------- */
  function route() {
    const m = location.hash.match(/^#\/([a-z-]+)\/(.+)$/);
    if (m && SCREENS[m[1]]) show(m[1], decodeURIComponent(m[2]));
    else if (cur.key) showList();
  }
  window.addEventListener('hashchange', route);
  window.CariRapor = {
    open(name, kod) {
      const k = NAME2KEY[name];
      if (!k) return toast(`${name} ekranı henüz yok`);
      location.hash = `#/${k}/${encodeURIComponent(kod)}`;
    },
  };

  /* ---------- Olaylar ---------- */
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-rep-back]')) {
      e.preventDefault();
      history.pushState('', '', location.pathname + location.search);
      showList();
    }
  });
  view.addEventListener('click', (e) => {
    const t = e.target;
    const scr = SCREENS[cur.key], c = cariOf(cur.kod);
    if (t.closest('[data-rep-run]')) {
      const f = readFilters(scr, c);
      const missing = scr.filters.filter((fd) => fd.req && !String(f[fd.id] ?? '').trim());
      $$('[data-rf]', view).forEach((i) => i.classList.toggle('is-invalid', missing.some((fd) => fd.id === i.dataset.rf)));
      if (missing.length) return toast(`${missing.map((fd) => fd.label).join(', ')} zorunlu`, 'error');
      cur.f = f;
      renderBody();
      return;
    }
    if (t.closest('[data-rep-reset]')) { cur.f = defaults(scr, c); cur.q = {}; show(cur.key, cur.kod); return; }
    if (t.closest('[data-rep-export]')) return toast(`${scr.title} · ${c.kod} Excel'e aktarılacak (prototip)`);
    const seg = t.closest('[data-rf-seg]');
    if (seg) {
      $$(`[data-rf-seg="${seg.dataset.rfSeg}"]`, view).forEach((b) => b.setAttribute('aria-checked', String(b === seg)));
      cur.f = readFilters(scr, c); renderBody(); return;
    }
    const tab = t.closest('[data-rep-tab]');
    if (tab) {
      cur.tab = Number(tab.dataset.repTab);
      $$('[data-rep-tab]', view).forEach((b, i) => { b.classList.toggle('is-active', i === cur.tab); b.setAttribute('aria-selected', String(i === cur.tab)); });
      renderBody(); return;
    }
    const th = t.closest('[data-rep-sort]');
    if (th) {
      const id = th.dataset.repSort, k = th.dataset.k, s = cur.sort[id];
      cur.sort[id] = { k, dir: s && s.k === k ? -s.dir : 1 };
      renderBody(); return;
    }
    const lst = t.closest('[data-rf-list]');
    if (lst) {
      if (lst.dataset.rfList === 'cari') return openCariPicker(lst);
      return toast('Liste açılacak (prototip)');
    }
  });
  view.addEventListener('input', (e) => {
    const q = e.target.closest('[data-rep-q]');
    if (!q) return;
    cur.q[q.dataset.repQ] = q.value;
    const pos = q.selectionStart;
    renderBody();
    const again = $(`[data-rep-q="${q.dataset.repQ}"]`, view);
    if (again) { again.focus(); again.setSelectionRange(pos, pos); }
  });
  view.addEventListener('change', (e) => {
    const g = e.target.closest('[data-rep-group]');
    if (g) { cur.group[g.dataset.repGroup] = g.value; renderBody(); return; }
    // Seçimler ve anahtarlar anında uygular; metin alanları "Listele" ile
    const scr = SCREENS[cur.key], c = cariOf(cur.kod);
    if (e.target.matches('select[data-rf], input[type="checkbox"][data-rf], input[type="date"][data-rf]')) { cur.f = readFilters(scr, c); renderBody(); }
    if (e.target.matches('[data-rf="cari"]')) {
      const hit = A.CARILER.find((x) => norm(x.kod) === norm(e.target.value.trim()));
      if (hit) location.hash = `#/${cur.key}/${encodeURIComponent(hit.kod)}`;
      else { e.target.classList.add('is-invalid'); toast('Cari Kodu listede yok', 'error'); }
    }
  });
  view.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('[data-rf]')) { e.preventDefault(); $('[data-rep-run]', view)?.click(); }
  });

  // Cari listesi: ekrandan çıkmadan başka cariye geçiş
  function openCariPicker(btn) {
    $('.rep-picker')?.remove();
    const box = document.createElement('div');
    box.className = 'menu rep-picker';
    box.setAttribute('role', 'listbox');
    box.innerHTML = A.CARILER.filter((x) => x.aktif).map((x) => `<button type="button" role="option" data-pick="${esc(x.kod)}"><b>${esc(x.kod)}</b><span>${esc(x.ad)}</span></button>`).join('');
    btn.closest('.frow').style.position = 'relative';
    btn.closest('.frow').appendChild(box);
    box.style.display = 'block';
    box.addEventListener('click', (ev) => {
      const p = ev.target.closest('[data-pick]');
      if (p) { box.remove(); location.hash = `#/${cur.key}/${encodeURIComponent(p.dataset.pick)}`; }
    });
    setTimeout(() => document.addEventListener('click', function off(ev) { if (!box.contains(ev.target)) { box.remove(); document.removeEventListener('click', off); } }), 0);
  }

  route();
})();
