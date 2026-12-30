/* =========================================================
   girus · Hızlı Satış Oluştur
   İşlem tipine göre fatura, irsaliye, sipariş ya da teklif oluşturur; belge
   ilgili modülün listesine düşer (teklif ekranı henüz yok, tarayıcıda saklanır).
   Genel Toplam = Mal Tutar − İskonto + KDV + Yuvarlatma.
   ========================================================= */
(() => {
  const { $, $$, esc, fmt2, money, round2, parseNum, iso, today, nowTime, read, write, toast, ic, lkCell, lookup, shell, fmtDate } = window.ORTAK;
  const F = window.FATURA, I = window.IRSALIYE, SP = window.SIPARIS;
  const TASLAK = 'girus.hizliSatis.taslak', TEKLIF = 'girus.teklifList.v1';
  const KDV = F.KDV * 100;
  const rows = (o) => Object.entries(o).map(([v, n]) => ({ v, n }));

  /* ---------- Listeler ---------- */
  const satis = (o, f) => rows(o).filter((x) => f(x.v));
  const ISLEM = {
    Fatura: { hareket: satis(F.HAREKET, (k) => F.tipOf(k) === 'Satış'), page: 'fatura.html', liste: 'Fatura listesi', load: F.load, save: F.save, nextNo: (l, y) => F.nextNo(l, 'Satış', y), pre: 'FTS' },
    İrsaliye: { hareket: satis(I.HAREKET, (k) => k !== 'IRS-201'), page: 'irsaliye.html', liste: 'İrsaliye listesi', load: I.load, save: I.save, nextNo: (l, y) => (window.TANIM && window.TANIM.numara ? window.TANIM.numara('İrsaliye', 'ZDI', window.ORTAK.today().startsWith(y) ? window.ORTAK.today() : `${y}-12-31`, l.map((r) => r.no)) : '') || sonraki(l, 'ZDI' + y), pre: 'ZDI' },
    Sipariş: { hareket: rows(SP.HAREKET), page: 'siparis-sevk.html', liste: 'Siparişten Toplu Sevk', load: SP.load, save: SP.save, nextNo: SP.nextNo, pre: 'SSP' },
    Teklif: { hareket: [{ v: 'TKL-101', n: 'Satış Teklifi' }], load: () => read(TEKLIF, []), save: (l) => write(TEKLIF, l), nextNo: (l, y) => sonraki(l, 'TKL' + y), pre: 'TKL' },
  };
  function sonraki(l, pre) { return pre + String(l.filter((r) => r.no.startsWith(pre)).reduce((m, r) => Math.max(m, +r.no.slice(7) || 0), 0) + 1).padStart(9, '0'); }
  const ISYERI = ((l) => { const T = window.TANIM, y = T && T.isyerleri ? T.isyerleri() : []; return [...y, ...l.filter((x) => !y.some((i) => i.v === x.v))]; })([{ v: 'ZDTEST', n: 'ZD TEST FİRMASI' }, { v: 'UYUM01', n: 'UYUMSOFT MERKEZ' }]);
  const TEMSILCI = [{ v: 'CURGEN', n: 'Çiğdem Ürgen' }, { v: 'AYILMAZ', n: 'Ahmet Yılmaz' }, { v: 'EDEMIR', n: 'Elif Demir' }, { v: 'MKAYA', n: 'Mert Kaya' }];
  // Yurt içi alıcılar; yabancı para birimli cariler Fatura ekranından işlenir
  const CARI = rows(I.CARI).filter((c) => c.v.startsWith('120 1'));
  const DEPO = [{ v: 'DP001', n: 'Merkez Depo' }, { v: 'DP002', n: 'Şube Depo' }];
  // Ürün ve hizmetler tanım kartlarından, fiyat carinin fiyat listesinden gelir
  const fiyatOf = (code) => { const c = $('#cari'), t = $('#tarih'), f = SP.fiyat({ code, cari: c ? c.value.trim() : '', tarih: (t && t.value) || today() }); return f ? Math.round(f.fiyat * (100 - f.isk) * 100) / 10000 : 0; };
  const STOKL = () => window.STOK.SECIM.map((k) => ({ v: k.v, n: k.n, unit: k.unit, depot: window.STOK.mevcut(k.v, 'DP001') > 0 ? 'DP001' : 'DP002', price: fiyatOf(k.v) }));
  const HFIYAT = { 'HZM-201': 25, 'HZM-202': 60 }, HIZMETL = () => window.TANIM.load('hizmet').filter((h) => h.aktif !== false && h.tip !== 'Alış').map((h) => ({ v: h.kod, n: h.ad, unit: h.birim, price: HFIYAT[h.kod] || 0 }));
  const ISK = [{ v: 'ISK001', n: '%5', r: 5 }, { v: 'ISK002', n: '%10', r: 10 }, { v: 'ISK003', n: '%2', r: 2 }];
  const OZ = [{ v: 'MGZ', n: 'Mağaza Satışı' }, { v: 'TEL', n: 'Telefonla Satış' }, { v: 'FUAR', n: 'Fuar Satışı' }];
  const VADEISK = [{ v: 'PESIN', n: 'Peşin · %5 iskonto', gun: 0, isk: 'ISK001' }, { v: 'V30', n: '30 gün vade', gun: 30, isk: '' }, { v: 'V60', n: '60 gün vade', gun: 60, isk: '' }];
  const ULKE = [{ v: 'TR', n: 'Türkiye' }];
  const IL = [{ v: '34', n: 'İstanbul' }, { v: '06', n: 'Ankara' }, { v: '35', n: 'İzmir' }];
  const ILCE = { 34: ['Kadıköy', 'Şişli', 'Fatih', 'Ümraniye'], '06': ['Çankaya', 'Keçiören', 'Yenimahalle'], 35: ['Konak', 'Bornova', 'Karşıyaka'] };
  const iskOran = (k) => (ISK.find((x) => x.v === k) || { r: 0 }).r;
  const kaynak = (l) => (l.tip === 'Hizmet' ? HIZMETL() : STOKL());

  let lines = [];
  const bos = () => ({ tip: 'Stok', depot: 'DP001', code: '', name: '', unit: '', qty: 0, price: 0, isk: '' });
  const v = (s) => $(s).value.trim();

  /* ---------- Sarı alanlar ---------- */
  let aciliyor = true;
  const lk = lookup({
    optionsOf(inp) {
      const k = inp.dataset.lk;
      return { isyeri: ISYERI, cari: CARI, temsilci: TEMSILCI, oz1: OZ, oz2: OZ, vadeIsk: VADEISK, iskKod: ISK, ulke: ULKE, il: IL, depo: DEPO, isk: ISK }[k]
        || (k === 'hareket' ? ISLEM[$('#islemTipi').value].hareket : k === 'ilce' ? (ILCE[v('#il')] || []).map((n, i) => ({ v: `${v('#il')}${String(i + 1).padStart(2, '0')}`, n })) : kaynak(lines[+inp.dataset.i]));
    },
    onPick(inp, o) {
      const k = inp.dataset.lk, l = inp.dataset.i !== undefined && lines[+inp.dataset.i];
      if (k === 'cari') $('#eFatura').checked = !!o && window.EBELGE.mukellef(o.v);
      if (k === 'iskKod') $('#iskOran').value = o ? `%${o.r}` : '';
      if (k === 'il') lk.set($('#ilce'), null);
      if (k === 'vadeIsk' && o && !aciliyor) { $('#vadeGun').value = o.gun; vade(); lk.setById('iskKod', o.isk); }
      if (k === 'depo') l.depot = o ? o.v : '';
      if (k === 'isk') { l.isk = o ? o.v : ''; satirYaz(+inp.dataset.i); }
      if (k === 'kod') {
        l.code = o ? o.v : ''; l.name = o ? o.n : ''; l.unit = o ? o.unit : '';
        if (o) { l.price = o.price; if (l.tip === 'Stok') l.depot = o.depot; if (!l.qty) l.qty = 1; }
        ciz(); const n = $(`#kalemBody [data-f="qty"][data-i="${inp.dataset.i}"]`); if (n) { n.focus(); n.select(); }
      }
      hesap();
    },
  });

  /* ---------- Kalemler ---------- */
  const tutar = (l) => round2((l.qty || 0) * (l.price || 0) * (1 - iskOran(l.isk) / 100));
  function ciz() {
    $('#kalemCount').textContent = `${lines.length} kalem`;
    $('#kalemBody').innerHTML = lines.length ? lines.map((l, i) => `<tr>
      <td class="num">${(i + 1) * 10}</td>
      <td><div class="select"><select data-f="tip" data-i="${i}" aria-label="Satır tipi"><option${l.tip === 'Stok' ? ' selected' : ''}>Stok</option><option${l.tip === 'Hizmet' ? ' selected' : ''}>Hizmet</option></select></div></td>
      <td>${l.tip === 'Stok' ? lkCell('depo', i, l.depot, 'İşyeri depo kodu', { req: true }) : ''}</td>
      <td>${lkCell('kod', i, l.code, 'Stok/hizmet kodu', { req: true })}</td><td class="mm-name" title="${esc(l.name)}">${esc(l.name)}</td><td>${esc(l.unit)}</td>
      ${['qty', 'price'].map((f) => `<td><input class="input num req" data-f="${f}" data-i="${i}" value="${l[f] ? fmt2.format(l[f]) : ''}" inputmode="decimal" autocomplete="off" aria-label="${f === 'qty' ? 'Miktar' : 'Birim fiyat'}"></td>`).join('')}
      <td>${lkCell('isk', i, l.isk, 'İskonto kodu')}</td><td class="num" data-oran="${i}">${fmt2.format(iskOran(l.isk))}</td><td class="num">${fmt2.format(KDV)}</td><td class="num" data-tutar="${i}">${fmt2.format(tutar(l))}</td>
      <td class="col-check"><button class="btn btn--icon btn--sm btn--danger-ghost" type="button" data-del="${i}" aria-label="Satırı sil">${ic('trash')}</button></td></tr>`).join('')
      : '<tr class="empty"><td colspan="13"><div class="empty-state"><strong>Kalem yok</strong></div></td></tr>';
    hesap();
  }
  function satirYaz(i) { $(`[data-tutar="${i}"]`).textContent = fmt2.format(tutar(lines[i])); $(`[data-oran="${i}"]`).textContent = fmt2.format(iskOran(lines[i].isk)); }
  const body = $('#kalemBody');
  body.addEventListener('click', (e) => { const b = e.target.closest('[data-del]'); if (b) { lines.splice(+b.dataset.del, 1); ciz(); } });
  body.addEventListener('change', (e) => { const s = e.target.closest('[data-f="tip"]'); if (s) { const l = lines[+s.dataset.i] = { ...bos(), tip: s.value }; if (l.tip === 'Hizmet') l.depot = ''; ciz(); } });
  body.addEventListener('input', (e) => {
    const f = e.target.closest('input[data-f]'); if (!f) return;
    const n = parseNum(f.value); f.classList.toggle('is-invalid', Number.isNaN(n) || n < 0);
    lines[+f.dataset.i][f.dataset.f] = Number.isNaN(n) ? 0 : n; satirYaz(+f.dataset.i); hesap();
  });
  body.addEventListener('focusout', (e) => { const f = e.target.closest('input[data-f]'); if (f && !f.classList.contains('is-invalid') && f.value.trim()) f.value = fmt2.format(parseNum(f.value)); });
  function ekle() { lines.push(bos()); ciz(); $(`#kalemBody [data-lk="kod"][data-i="${lines.length - 1}"]`).focus(); }
  $('#btnSatir').addEventListener('click', ekle);
  body.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-f="price"]') && +e.target.dataset.i === lines.length - 1) { e.preventDefault(); ekle(); } });

  /* ---------- Hesap ---------- */
  function toplam() {
    const brut = round2(lines.reduce((s, l) => s + round2((l.qty || 0) * (l.price || 0)), 0));
    const satirNet = round2(lines.reduce((s, l) => s + tutar(l), 0));
    const net = round2(satirNet * (1 - iskOran(v('#iskKod')) / 100));
    const kdv = round2(net * KDV / 100);
    return { brut, isk: round2(brut - net), net, kdv, genel: round2(net + kdv + (parseNum($('#yuv').value) || 0)) };
  }
  function hesap() {
    const t = toplam();
    $('#sMal').textContent = money(t.brut); $('#sIsk').textContent = money(t.isk); $('#sKdv').textContent = money(t.kdv); $('#sGenel').textContent = money(t.genel);
    taslakYaz();
  }
  function vade() {
    const n = parseNum($('#vadeGun').value), t = $('#tarih').value;
    $('#vadeGun').classList.toggle('is-invalid', !(Number.isInteger(n) && n >= 0));
    if (!t || !(n >= 0)) { $('#vadeTarih').value = ''; return ''; }
    const d = new Date(t + 'T00:00:00'); d.setDate(d.getDate() + n); $('#vadeTarih').value = fmtDate(iso(d)); return iso(d);
  }

  /* ---------- Taslak: "Satırları otomatik kaydet" ---------- */
  const ALANLAR = ['islemTipi', 'isyeri', 'hareket', 'cari', 'tarih', 'no', 'seri', 'sira', 'vadeGun', 'temsilci', 'oz1', 'oz2', 'vadeIsk', 'iskKod', 'aciklama1', 'aciklama2', 'aciklama3', 'arsivAd', 'arsivSoyad', 'email', 'yuv', 'adres1', 'adres2', 'adres3', 'ulke', 'il', 'ilce', 'posta', ...Array.from({ length: 10 }, (_, i) => `genel${i + 1}`)];
  function taslakYaz() {
    if (aciliyor || !$('#otoKaydet').checked) return;
    write(TASLAK, { f: Object.fromEntries(ALANLAR.map((a) => [a, $('#' + a).value])), yerel: $('#yerelPara').checked, lines });
  }
  const taslakSil = () => { try { localStorage.removeItem(TASLAK); } catch (e) { /* yoksay */ } };
  $('main').addEventListener('input', (e) => { if (!e.target.closest('#kalemBody')) { if (e.target.id !== 'vadeGun') e.target.classList.remove('is-invalid'); hesap(); } });
  $('main').addEventListener('change', taslakYaz);
  $('#otoKaydet').addEventListener('change', () => { if (!$('#otoKaydet').checked) { taslakSil(); toast('Otomatik kayıt kapatıldı'); } });
  $('#vadeGun').addEventListener('input', vade); $('#tarih').addEventListener('change', vade);
  $('#yuv').addEventListener('input', () => $('#yuv').classList.toggle('is-invalid', Number.isNaN(parseNum($('#yuv').value))));
  $('#yuv').addEventListener('focusout', () => { const n = parseNum($('#yuv').value); if (v('#yuv') && !Number.isNaN(n)) $('#yuv').value = fmt2.format(n); });
  $('#islemTipi').addEventListener('change', () => { lk.setById('hareket', ISLEM[$('#islemTipi').value].hareket[0].v); $('#no').value = ''; });

  function doldur(d) {
    aciliyor = true;
    const f = d ? d.f : { islemTipi: 'Fatura', isyeri: 'ZDTEST', hareket: 'FTS-101', tarih: today(), vadeGun: '30', temsilci: 'CURGEN', ulke: 'TR' };
    // Liste alanları sırayla: il, ilçeyi temizlediği için önce gelir
    ALANLAR.forEach((a) => { const el = $('#' + a); el.classList.remove('is-invalid'); if (el.dataset.lk) lk.setById(a, f[a] || ''); else el.value = f[a] || ''; });
    $('#yerelPara').checked = !!(d && d.yerel);
    lines = d ? d.lines : [bos()];
    vade(); ciz(); aciliyor = false;
  }

  /* ---------- Sekmeler ---------- */
  const tabs = $$('.tab');
  function sekme(id) { tabs.forEach((t) => { const on = t.id === 't-' + id; t.classList.toggle('is-active', on); t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; $('#' + t.getAttribute('aria-controls')).hidden = !on; }); }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => sekme(t.id.slice(2)));
    t.addEventListener('keydown', (e) => { const n = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (n) { const x = tabs[(i + n + tabs.length) % tabs.length]; x.click(); x.focus(); } });
  });

  /* ---------- Oluştur ---------- */
  function hataAlan(sel, msg) { const el = $(sel); sekme(el.closest('.tab-panel').id.slice(2)); el.classList.add('is-invalid'); el.focus(); toast(msg, 'error'); }
  function gecerli(op, list) {
    const miss = [['#isyeri', 'İşyeri Kodu'], ['#hareket', 'Hareket Kodu'], ['#cari', 'Cari Kodu'], ['#tarih', 'Belge Tarihi']].filter(([s]) => !v(s));
    if (miss.length) { miss.forEach(([s]) => $(s).classList.add('is-invalid')); return hataAlan(miss[0][0], 'Zorunlu alanları doldurun: ' + miss.map((m) => m[1]).join(', ')); }
    const bad = $('main .input.is-invalid'); if (bad) { sekme(bad.closest('.tab-panel').id.slice(2)); bad.focus(); return toast('Hatalı alanları düzeltin', 'error'); }
    const tk = op !== ISLEM.Teklif && window.TANIM && window.TANIM.tarihKural && window.TANIM.tarihKural(op === ISLEM.Fatura ? 'Fatura' : op === ISLEM.İrsaliye ? 'İrsaliye' : 'Satış Siparişi', v('#tarih'), v('#isyeri')); if (tk) return hataAlan('#tarih', tk);
    if (v('#tarih') > today() && op !== ISLEM.Teklif) return hataAlan('#tarih', 'Belge tarihi bugünden sonra olamaz');
    if (v('#no') && list.some((x) => x.no === v('#no'))) return hataAlan('#no', `${v('#no')} numaralı belge zaten var`);
    if (v('#email') && !/^\S+@\S+\.\S+$/.test(v('#email'))) return hataAlan('#email', 'E-posta adresi geçersiz');
    if (!lines.length) { sekme('satis'); toast('En az bir kalem ekleyin', 'error'); return false; }
    const i = lines.findIndex((l) => !l.code || (l.tip === 'Stok' && !l.depot) || !(l.qty > 0) || !(l.price > 0));
    if (i >= 0) {
      const l = lines[i], [s, n] = !l.code ? ['data-lk="kod"', 'kod'] : l.tip === 'Stok' && !l.depot ? ['data-lk="depo"', 'depo'] : !(l.qty > 0) ? ['data-f="qty"', 'miktar'] : ['data-f="price"', 'birim fiyat'];
      return hataAlan(`#kalemBody [${s}][data-i="${i}"]`, `${(i + 1) * 10} numaralı satırda ${n} eksik`);
    }
    if (Math.abs(parseNum($('#yuv').value) || 0) >= 1) return hataAlan('#yuv', 'Yuvarlatma en fazla ±0,99 olabilir');
    return true;
  }
  $('#btnOlustur').addEventListener('click', () => {
    const tip = $('#islemTipi').value, op = ISLEM[tip], list = op.load();
    if (!gecerli(op, list)) return;
    const t = toplam(), alt = 1 - iskOran(v('#iskKod')) / 100, tarih = v('#tarih');
    const no = v('#no') || op.nextNo(list, tarih.slice(0, 4));
    const rec = {
      id: list.reduce((m, r) => Math.max(m, r.id), tip === 'Teklif' ? 9000 : 0) + 1, isyeri: v('#isyeri'), hareket: v('#hareket'), cari: v('#cari'), tarih, no, para: 'TRY', kurTip: 'Döviz Satış', kur: 1, temsilci: v('#temsilci'),
      aciklama: [1, 2, 3].map((i) => v(`#aciklama${i}`)).filter(Boolean).join(' · '),
      // Belge ekranları iskontosuz hesap yapar: fiyat iskontolar düşülmüş yazılır, asıl fiyat listeFiyat'ta kalır
      lines: lines.map((l) => ({ code: l.code, name: l.name, unit: l.unit, depot: l.depot, qty: l.qty, price: Math.round(l.price * (1 - iskOran(l.isk) / 100) * alt * 10000) / 10000, listeFiyat: l.price, ...(l.tip === 'Hizmet' ? { muh: true } : {}) })),
    };
    if (tip === 'Fatura') Object.assign(rec, { tip: 'Satış', kaynak: 'Elle', irs: '', vade: vade(), vadeGun: parseNum($('#vadeGun').value), durum: 'Taslak', total: t.genel });
    if (tip === 'İrsaliye') Object.assign(rec, { saat: nowTime(), km: 'KM01', durum: 'İrsaliye' });
    if (tip === 'Sipariş' || tip === 'Teklif') Object.assign(rec, { durum: 'Açık' });
    list.push(rec); op.save(list);
    const el = $('#sonuc');
    el.innerHTML = `${ic('check', '')}<div style="flex:1"><b>${tip} oluşturuldu · ${esc(no)}</b><ul><li>${esc(I.CARI[rec.cari])} · ${rec.lines.length} kalem · genel toplam ${money(t.genel)}</li></ul></div>${op.page ? `<a class="btn btn--sm" href="${op.page}${tip === 'Sipariş' ? '' : `?sec=${rec.id}`}">${op.liste}</a>` : ''}`;
    el.hidden = false;
    taslakSil(); doldur(null); taslakSil(); sekme('satis');
    window.scrollTo({ top: 0 });
    toast(`${tip} oluşturuldu · ${no}`, 'success');
  });
  const btnT = $('#btnTemizle');
  btnT.addEventListener('click', () => {
    if (!btnT.classList.contains('btn--danger')) { btnT.classList.add('btn--danger'); btnT.querySelector('span').textContent = 'Temizlemeyi onayla'; setTimeout(sifirla, 4000); return; }
    sifirla(); taslakSil(); doldur(null); taslakSil(); $('#sonuc').hidden = true; sekme('satis'); toast('Form temizlendi');
  });
  function sifirla() { btnT.classList.remove('btn--danger'); btnT.querySelector('span').textContent = 'Temizle'; }

  const d = read(TASLAK, null);
  doldur(d); sekme('satis');
  if (d) toast('Kaydedilmiş taslak açıldı');
  shell();
})();
