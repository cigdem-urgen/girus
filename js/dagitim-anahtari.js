/* =========================================================
   girus · Dağıtım Anahtarı
   Liste + dağılım detayı ve anahtar formu:
   ?yeni · ?id=X (düzelt) · ?id=X&mod=incele · ?kopya=X
   Oran tipinde satırların toplamı %100 olmalıdır; Miktar tipinde pay,
   satır miktarının toplama bölümüdür.
   ========================================================= */
(() => {
  const { $, $$, esc, norm, fmt2, round2, parseNum, read, write, toast, ic, lkCell, lookup, shell } = window.ORTAK;
  const KEY = 'girus.dagitimList.v1';
  const ISYERI = ((l) => { const T = window.TANIM, y = T && T.isyerleri ? T.isyerleri() : []; return [...y, ...l.filter((x) => !y.some((i) => i.v === x.v))]; })([{ v: 'ZDTEST', n: 'ZD TEST FİRMASI' }, { v: 'UYUM01', n: 'UYUMSOFT MERKEZ' }]);
  const MUH = [{ v: '760 01 001', n: 'Nakliye Gideri' }, { v: '760 02 001', n: 'Reklam Gideri' }, { v: '770 01 001', n: 'Elektrik Gideri' }, { v: '770 01 002', n: 'Kira Gideri' }, { v: '770 01 003', n: 'Haberleşme Gideri' }, { v: '740 01 001', n: 'Üretim Enerji Gideri' }];
  const HIZ = [{ v: 'HZM-301', n: 'Kargo Hizmeti' }, { v: 'HZM-302', n: 'Temizlik Hizmeti' }, { v: 'HZM-303', n: 'Güvenlik Hizmeti' }];
  const KDV = [{ v: 'KDV-20', n: '%20 KDV' }, { v: 'KDV-10', n: '%10 KDV' }, { v: 'KDV-0', n: 'KDV yok' }];
  const GG = [{ v: 'GDR-YON', n: 'Yönetim Giderleri', t: 'Gider' }, { v: 'GDR-SAT', n: 'Satış Pazarlama Giderleri', t: 'Gider' }, { v: 'GDR-URT', n: 'Üretim Giderleri', t: 'Gider' }, { v: 'GLR-YAN', n: 'Yansıtma Gelirleri', t: 'Gelir' }];
  const kart = (l) => (l.tip === 'Hizmet' ? HIZ : MUH);
  const ggTip = (k) => (GG.find((x) => x.v === k) || { t: '' }).t;
  const L = (tip, kod, deger, gg, kalem = '') => ({ tip, kod, name: (tip === 'Hizmet' ? HIZ : MUH).find((x) => x.v === kod).n, deger, kdv: 'KDV-20', gg, kalem });
  const SEED = [
    { id: 201, isyeri: 'ZDTEST', kod: 'ELK-3PAY', tip: 'Oran', aciklama: 'Elektrik faturası: yönetim, satış, üretim', lines: [L('Muhasebe', '770 01 001', 25, 'GDR-YON', 'Ofis payı'), L('Muhasebe', '760 02 001', 15, 'GDR-SAT', 'Mağaza payı'), L('Muhasebe', '740 01 001', 60, 'GDR-URT', 'Atölye payı')] },
    { id: 202, isyeri: 'ZDTEST', kod: 'KIRA-2PAY', tip: 'Oran', aciklama: 'Kira: ofis ve depo', lines: [L('Muhasebe', '770 01 002', 70, 'GDR-YON'), L('Muhasebe', '760 01 001', 30, 'GDR-SAT')] },
    { id: 203, isyeri: 'ZDTEST', kod: 'KRG-ADET', tip: 'Miktar', aciklama: 'Kargo: gönderi adedine göre', lines: [L('Hizmet', 'HZM-301', 120, 'GDR-SAT', 'İnternet siparişleri'), L('Muhasebe', '760 01 001', 80, 'GDR-SAT', 'Bayi sevkleri')] },
  ];
  let list = read(KEY, null) || JSON.parse(JSON.stringify(SEED));
  const toplamOf = (ls) => round2(ls.reduce((s, l) => s + (l.deger || 0), 0));
  const pay = (r, l) => (r.tip === 'Oran' ? l.deger : toplamOf(r.lines) ? (l.deger / toplamOf(r.lines)) * 100 : 0);
  const go = (q) => { location.search = q; };

  // Liste görünümü js/ekran-belgeler.js'tedir
  window.DAGITIM = { load: () => read(KEY, null) || list, save: (l) => write(KEY, l), pay, ggTip };
  if (!/[?&](yeni|id|kopya)\b/.test(location.search)) return;

  /* ---------- Form ---------- */
  let rec = null, lines = [], ro = false;
  const oran = () => $('#tip').value === 'Oran';
  const lk = lookup({
    optionsOf: (inp) => ({ isyeri: ISYERI, kdv: KDV, gg: GG }[inp.dataset.lk] || kart(lines[+inp.dataset.i])),
    onPick(inp, o) {
      const k = inp.dataset.lk, l = lines[+inp.dataset.i]; if (k === 'isyeri') return;
      l[k === 'kart' ? 'kod' : k] = o ? o.v : '';
      if (k === 'kart') { l.name = o ? o.n : ''; $(`[data-ad="${inp.dataset.i}"]`).textContent = l.name; }
      if (k === 'gg') $(`[data-ggt="${inp.dataset.i}"]`).textContent = ggTip(l.gg);
    },
  });
  const bos = () => ({ tip: 'Muhasebe', kod: '', name: '', deger: 0, kdv: 'KDV-20', gg: '', kalem: '' });
  const off = () => (ro ? ' readonly' : '');
  function ciz() {
    $('#satirCount').textContent = `${lines.length} satır`;
    $('#satirBody').innerHTML = lines.length ? lines.map((l, i) => `<tr>
      <td><div class="select"><select data-f="tip" data-i="${i}" aria-label="Tip"${ro ? ' disabled' : ''}><option${l.tip === 'Muhasebe' ? ' selected' : ''}>Muhasebe</option><option${l.tip === 'Hizmet' ? ' selected' : ''}>Hizmet</option></select></div></td>
      <td>${lkCell('kart', i, l.kod, 'Muhasebe/hizmet kodu', { req: true, off: ro })}</td><td class="mm-name" data-ad="${i}">${esc(l.name)}</td>
      <td><input class="input num req" data-f="deger" data-i="${i}" value="${l.deger ? fmt2.format(l.deger) : ''}" inputmode="decimal" autocomplete="off" aria-label="Oran ya da miktar"${off()}></td>
      <td>${lkCell('kdv', i, l.kdv, 'KDV kodu', { off: ro })}</td><td>${lkCell('gg', i, l.gg, 'Gelir gider kodu', { off: ro })}</td><td data-ggt="${i}">${ggTip(l.gg)}</td>
      <td><input class="input" data-f="kalem" data-i="${i}" value="${esc(l.kalem)}" maxlength="60" autocomplete="off" aria-label="Kalem adı"${off()}></td>
      <td class="col-check">${ro ? '' : `<button class="btn btn--icon btn--sm btn--danger-ghost" type="button" data-del="${i}" aria-label="Satırı sil">${ic('trash')}</button>`}</td></tr>`).join('')
      : '<tr class="empty"><td colspan="9"><div class="empty-state"><strong>Satır yok</strong></div></td></tr>';
    topla();
  }
  function topla() {
    const t = toplamOf(lines), k = round2(100 - t);
    $('#thDeger').textContent = oran() ? 'Oran %' : 'Miktar'; $('#topLabel').textContent = oran() ? 'Oran Toplam' : 'Miktar Toplam';
    $('#topDeger').textContent = fmt2.format(t);
    $('#topNot').innerHTML = !oran() ? 'Pay, satır miktarının toplama oranıdır' : k === 0 ? '<span class="da-tamam">%100 tamam</span>' : `<span class="da-eksik">${k > 0 ? `%${fmt2.format(k)} eksik` : `%${fmt2.format(-k)} fazla`}</span>`;
    $('#btnEsit').hidden = ro || !oran(); $('#btnEsit').disabled = !(k > 0 && lines.some((l) => !l.deger));
  }
  const sb = $('#satirBody');
  sb.addEventListener('click', (e) => { const b = e.target.closest('[data-del]'); if (b) { lines.splice(+b.dataset.del, 1); ciz(); } });
  sb.addEventListener('change', (e) => { const s = e.target.closest('select[data-f]'); if (s) { Object.assign(lines[+s.dataset.i], { tip: s.value, kod: '', name: '' }); ciz(); } });
  sb.addEventListener('input', (e) => {
    const f = e.target.closest('input[data-f]'); if (!f) return;
    if (f.dataset.f === 'kalem') { lines[+f.dataset.i].kalem = f.value; return; }
    const n = parseNum(f.value); f.classList.toggle('is-invalid', Number.isNaN(n) || n < 0); lines[+f.dataset.i].deger = Number.isNaN(n) ? 0 : n; topla();
  });
  sb.addEventListener('focusout', (e) => { const f = e.target.closest('[data-f="deger"]'); if (f && !f.classList.contains('is-invalid') && f.value.trim()) { const n = round2(parseNum(f.value)); lines[+f.dataset.i].deger = n; f.value = fmt2.format(n); topla(); } });
  $('#btnSatir').addEventListener('click', () => { lines.push(bos()); ciz(); $(`#satirBody [data-lk="kart"][data-i="${lines.length - 1}"]`).focus(); });
  // Boş oranlara kalanı böler; kuruş farkı son satıra yazılır
  $('#btnEsit').addEventListener('click', () => {
    const b = lines.filter((l) => !l.deger), kalan = round2(100 - toplamOf(lines)), p = Math.floor((kalan / b.length) * 100) / 100;
    b.forEach((l, i) => { l.deger = i < b.length - 1 ? p : round2(kalan - p * (b.length - 1)); }); ciz();
  });
  $('#tip').addEventListener('change', topla);
  $$('#viewForm .card .input').forEach((el) => el.addEventListener('input', () => el.classList.remove('is-invalid')));

  function kaydet(yeniSonra) {
    const v = (s) => $(s).value.trim(), hata = (s, m) => { const el = $(s); if (el) { el.classList.add('is-invalid'); el.focus(); } toast(m, 'error'); };
    const miss = [['#isyeri', 'İşyeri Kodu'], ['#kod', 'Dağıtım Şablon Kodu'], ['#aciklama', 'Açıklama']].filter(([s]) => !v(s));
    if (miss.length) { miss.forEach(([s]) => $(s).classList.add('is-invalid')); return hata(miss[0][0], 'Zorunlu alanları doldurun: ' + miss.map((m) => m[1]).join(', ')); }
    if (list.some((x) => x !== rec && x.isyeri === v('#isyeri') && norm(x.kod) === norm(v('#kod')))) return hata('#kod', `${v('#kod')} kodlu anahtar zaten var`);
    if (!lines.length) return toast('En az bir satır ekleyin', 'error');
    const i = lines.findIndex((l) => !l.kod || !(l.deger > 0));
    if (i >= 0) return hata(`#satirBody [${lines[i].kod ? 'data-f="deger"' : 'data-lk="kart"'}][data-i="${i}"]`, `${i + 1}. satırda ${lines[i].kod ? (oran() ? 'oran' : 'miktar') : 'kart kodu'} eksik`);
    if ($$('#viewForm .input.is-invalid').length) return toast('Hatalı alanları düzeltin', 'error');
    if (oran() && toplamOf(lines) !== 100) return toast(`Oran toplamı %100 olmalı, şu an %${fmt2.format(toplamOf(lines))}`, 'error');
    const yeni = !rec;
    if (yeni) { rec = { id: list.reduce((m, x) => Math.max(m, x.id), 200) + 1 }; list.push(rec); }
    Object.assign(rec, { isyeri: v('#isyeri'), kod: v('#kod'), tip: v('#tip'), aciklama: v('#aciklama'), lines: lines.map((l) => ({ ...l })) });
    write(KEY, list); toast(`${rec.kod} ${yeni ? 'kaydedildi' : 'güncellendi'}`, 'success');
    if (yeniSonra) return go('?yeni');
    history.replaceState(null, '', `?id=${rec.id}`); form(rec, 'duzelt'); return rec.id;
  }
  $('#btnKaydet').addEventListener('click', () => kaydet(false));
  $('#btnKaydetYeni').addEventListener('click', () => kaydet(true));
  $('#btnListe').addEventListener('click', () => go(rec ? `?sec=${rec.id}` : ''));

  function form(src, mode) {
    $('#viewForm').hidden = false;
    rec = mode === 'duzelt' || mode === 'incele' ? src : null; ro = mode === 'incele';
    lk.setById('isyeri', src ? src.isyeri : 'ZDTEST');
    $('#tip').value = src ? src.tip : 'Oran'; $('#tip').disabled = ro;
    $('#kod').value = rec ? rec.kod : ''; $('#aciklama').value = src ? src.aciklama : '';
    ['#isyeri', '#kod', '#aciklama'].forEach((s) => ($(s).readOnly = ro)); $('#viewForm .form-flow [data-lk-btn]').disabled = ro;
    lines = src ? src.lines.map((l) => ({ ...l })) : [bos()]; ciz();
    ['#btnKaydet', '#btnKaydetYeni', '#btnSatir'].forEach((s) => ($(s).hidden = ro));
    const t = rec ? `Dağıtım Anahtarı · ${rec.kod}` : mode === 'kopya' ? 'Yeni Dağıtım Anahtarı (kopya)' : 'Yeni Dağıtım Anahtarı';
    $('#formTitle').textContent = t; $('#crumbCur').textContent = t; document.title = `${t} · girus`;
    $('#formSub').textContent = ro ? 'Yalnız görüntüleme' : 'Oran tipinde satırların toplamı %100 olmalı.';
    window.KARTMODU.kur({ mod: mode, ad: 'Dağıtım anahtarı', form: 'dagitim-anahtari.html', liste: 'dagitim-anahtari.html', id: rec && rec.id, no: rec && rec.kod, idler: list.map((x) => x.id), kaydet: () => kaydet(false), sil: () => { list.splice(list.indexOf(rec), 1); write(KEY, list); } });
  }

  const qs = new URLSearchParams(location.search), byId = (id) => list.find((x) => x.id === +id);
  if (qs.has('yeni')) form(null, 'yeni');
  else if (byId(qs.get('id'))) form(byId(qs.get('id')), qs.get('mod') === 'incele' ? 'incele' : 'duzelt');
  else if (byId(qs.get('kopya'))) form(byId(qs.get('kopya')), 'kopya');
  else return location.replace(location.pathname);
  shell();
})();
