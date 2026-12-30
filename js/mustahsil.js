/* =========================================================
   girus · Müstahsil Makbuz İşlemleri
   Liste (filtre + sütun filtreleri + sayfalama) ve makbuz formu:
   ?yeni · ?id=X (düzelt) · ?id=X&mod=incele · ?kopya=X
   Kesintiler (stopaj, borsa, Bağ-Kur, fon) mal tutarından hesaplanır;
   Ödenecek Yekün = Mal Tutarı − Kesinti Toplamı + Yuvarlatma.
   ========================================================= */
(() => {
  // Liste görünümü js/ekran-belgeler.js'tedir; burada yalnız form çalışır
  if (!/[?&](yeni|id|kopya)\b/.test(location.search)) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = (s) => String(s ?? '').toLocaleLowerCase('tr-TR');
  const fmt2 = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmt4 = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  const fmtDate = (iso) => (iso ? iso.split('-').reverse().join('.') : '');
  const SYM = { TRY: '₺', USD: '$', EUR: '€' };
  const money = (n, cur = 'TRY') => `${fmt2.format(n || 0)}\u00a0${SYM[cur] || cur}`;
  const parseNum = (v) => { const s = String(v ?? '').trim().replace(/\s/g, ''); if (!s) return 0; const n = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s); return Number.isFinite(n) ? n : NaN; };
  const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const nowTime = () => new Date().toTimeString().slice(0, 5);

  /* ---------- Listeler ve kayıtlar: js/mustahsil-data.js ---------- */
  const { ISYERI, HAREKET, URETICI, PARA, KUR, DEPO, STOK, MUH, HIZ, ENT, OZ, KES, STATE, rateOf, load, save, calc } = window.MUSTAHSIL;
  let list = load();

  /* ---------- Bildirim ---------- */
  const toastEl = $('#toast');
  function toast(msg, kind) {
    toastEl.textContent = msg;
    toastEl.className = 'toast is-visible' + (kind ? ' is-' + kind : '');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => toastEl.classList.remove('is-visible'), 3400);
  }

  function optionsOf(key) {
    switch (key) {
      case 'isyeri': case 'fIsyBas': case 'fIsyBit': return ISYERI;
      case 'hareket': return Object.entries(HAREKET).map(([v, n]) => ({ v, n }));
      case 'cari': return Object.entries(URETICI).map(([v, n]) => ({ v, n }));
      case 'para': return PARA;
      case 'entKod': return ENT;
      case 'oz1': case 'oz2': return OZ;
      case 'stopaj': case 'borsa': case 'bagkur': case 'fon': return KES[key].map((x) => ({ v: x.v, n: `%${fmtRate(x.r)} · ${x.n}` }));
      case 'depo': return DEPO;
      case 'stok': return STOK;
      case 'muh': return MUH;
      case 'hiz': return HIZ;
      default: return [];
    }
  }
  const fmtRate = (r) => String(r).replace('.', ',');

  /* =========================================================
     FORM
     ========================================================= */
  let rec = null, lines = [], readOnly = false;

  /* ---------- Sarı alanlar ---------- */
  const menu = $('#lkMenu');
  let lkInput = null, lkItems = [], lkActive = 0;
  const lkKey = (inp) => (inp.dataset.lk === 'kod' ? ({ Muhasebe: 'muh', Hizmet: 'hiz' }[lines[+inp.dataset.i]?.tip] || 'stok') : inp.dataset.lk);
  function openList(input) {
    const typed = input.dataset.typed === '1' ? norm(input.value.trim()) : '';
    lkItems = optionsOf(lkKey(input)).filter((o) => !typed || norm(o.v).includes(typed) || norm(o.n).includes(typed));
    if (!lkItems.length) { closeList(); if (!typed) toast('Listede kayıt yok'); return; }
    lkInput = input; lkActive = 0;
    menu.innerHTML = lkItems.map((o, i) => `<button type="button" role="option" data-i="${i}" class="${i ? '' : 'is-active'}"><b>${esc(o.v)}</b><span>${esc(o.n)}</span></button>`).join('');
    const r = input.closest('.input-group').getBoundingClientRect();
    Object.assign(menu.style, { left: `${r.left}px`, top: `${r.bottom + 4}px`, minWidth: `${Math.max(r.width, 300)}px`, display: 'block' });
    menu.hidden = false;
  }
  function closeList() { menu.hidden = true; menu.style.display = ''; lkInput = null; }
  const mark = () => $$('button', menu).forEach((b, i) => { b.classList.toggle('is-active', i === lkActive); if (i === lkActive) b.scrollIntoView({ block: 'nearest' }); });
  function pick(i) { const inp = lkInput, o = lkItems[i]; closeList(); setPicked(inp, o); inp.focus(); }
  function setPicked(inp, o) {
    inp.value = o ? o.v : ''; inp.dataset.typed = ''; inp.classList.remove('is-invalid');
    const nm = $(`[data-lk-name="${inp.id}"]`);
    if (nm) nm.value = o ? o.n : '';
    const k = inp.dataset.lk;
    if (KES[k]) { $(`#${k}Oran`).value = o ? `%${fmtRate(rateOf(k, o.v))}` : ''; recalc(); }
    if (k === 'para') { const kur = KUR[inp.value] || 1; $('#kur').value = fmt4.format(kur); $('#kur').readOnly = readOnly || inp.value === 'TRY'; recalc(); }
    if (k === 'hareket' && o && !readOnly) { setPicked($('#stopaj'), optionsOf('stopaj').find((x) => x.v === (o.v === 'MM-102' ? 'STP-1' : 'STP-2'))); }
    if (k === 'depo') lines[+inp.dataset.i].depot = inp.value;
    if (k === 'kod') {
      const l = lines[+inp.dataset.i], src = ({ Muhasebe: MUH, Hizmet: HIZ }[l.tip] || STOK).find((x) => x.v === inp.value);
      l.code = inp.value; l.name = src ? src.n : ''; l.unit = src ? src.unit : '';
      if (src && !l.price) l.price = src.price;
      renderLines(); const next = $(`#kalemBody [data-f="qty"][data-i="${inp.dataset.i}"]`); if (next) next.focus();
    }
  }
  menu.addEventListener('mousedown', (e) => e.preventDefault());
  menu.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) pick(+b.dataset.i); });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lk-btn]');
    if (b) { const inp = b.closest('.input-group').querySelector('input'); if (inp.readOnly) return; inp.dataset.typed = ''; inp.focus(); openList(inp); return; }
    if (!e.target.closest('#lkMenu')) closeList();
  });
  document.addEventListener('input', (e) => {
    const inp = e.target.closest('[data-lk]');
    if (!inp) return;
    inp.dataset.typed = '1'; inp.classList.remove('is-invalid');
    const nm = $(`[data-lk-name="${inp.id}"]`);
    if (nm) nm.value = '';
    if (inp.value.trim()) openList(inp); else closeList();
  });
  document.addEventListener('keydown', (e) => {
    const inp = e.target.closest && e.target.closest('[data-lk]');
    if (!inp) return;
    const isOpen = !menu.hidden && lkInput === inp;
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!isOpen) openList(inp); else { lkActive = (lkActive + 1) % lkItems.length; mark(); } }
    else if (e.key === 'ArrowUp' && isOpen) { e.preventDefault(); lkActive = (lkActive - 1 + lkItems.length) % lkItems.length; mark(); }
    else if (e.key === 'Enter' && isOpen) { e.preventDefault(); pick(lkActive); }
    else if (e.key === 'Escape' && isOpen) closeList();
  });
  document.addEventListener('focusout', (e) => {
    const inp = e.target.closest && e.target.closest('[data-lk]');
    if (!inp || !inp.value.trim() || inp.dataset.typed !== '1') return;
    const o = optionsOf(lkKey(inp)).find((x) => norm(x.v) === norm(inp.value.trim()));
    if (o) return setPicked(inp, o);
    inp.classList.add('is-invalid');
    toast(`"${inp.value.trim()}" listede yok`, 'error');
  });

  /* ---------- Kalemler ---------- */
  const lk = (lkName, i, val, label, req) => `<div class="input-group lk"><input class="input${req ? ' req' : ''}" data-lk="${lkName}" data-i="${i}" value="${esc(val)}" autocomplete="off" aria-label="${label}"${readOnly ? ' readonly' : ''}><button type="button" class="input-group__btn" data-lk-btn aria-label="${label} listesini aç"${readOnly ? ' disabled' : ''}><svg class="ic ic--sm"><use href="#i-more"/></svg></button></div>`;
  function renderLines() {
    $('#kalemCount').textContent = `${lines.length} kalem`;
    $('#kalemBody').innerHTML = lines.length ? lines.map((l, i) => `<tr>
      <td class="num">${(i + 1) * 10}</td>
      <td><div class="select"><select data-f="tip" data-i="${i}" aria-label="Satır tipi"${readOnly ? ' disabled' : ''}><option${l.tip === 'Stok' ? ' selected' : ''}>Stok</option><option${l.tip === 'Muhasebe' ? ' selected' : ''}>Muhasebe</option><option${l.tip === 'Hizmet' ? ' selected' : ''}>Hizmet</option></select></div></td>
      <td>${l.tip === 'Stok' ? lk('depo', i, l.depot, 'Depo', true) : ''}</td>
      <td>${lk('kod', i, l.code, 'Stok / muhasebe kodu', true)}</td>
      <td class="mm-name" title="${esc(l.name)}">${esc(l.name)}</td><td>${esc(l.unit)}</td>
      <td><input class="input num req" data-f="qty" data-i="${i}" value="${l.qty ? fmt2.format(l.qty) : ''}" inputmode="decimal" autocomplete="off" aria-label="Miktar"${readOnly ? ' readonly' : ''}></td>
      <td><input class="input num req" data-f="price" data-i="${i}" value="${l.price ? fmt2.format(l.price) : ''}" inputmode="decimal" autocomplete="off" aria-label="Birim fiyat"${readOnly ? ' readonly' : ''}></td>
      <td class="num" data-tutar="${i}">${fmt2.format((l.qty || 0) * (l.price || 0))}</td>
      <td class="col-check">${readOnly ? '' : `<button class="btn btn--icon btn--sm btn--danger-ghost" type="button" data-del="${i}" aria-label="Satırı sil"><svg class="ic ic--sm"><use href="#i-trash"/></svg></button>`}</td></tr>`).join('')
      : '<tr class="empty"><td colspan="10"><div class="empty-state"><strong>Kalem yok</strong></div></td></tr>';
    recalc();
  }
  function addLine() { lines.push({ tip: 'Stok', depot: 'DP003', code: '', name: '', unit: '', qty: 0, price: 0 }); renderLines(); $(`#kalemBody [data-lk="kod"][data-i="${lines.length - 1}"]`).focus(); }
  $('#btnSatir').addEventListener('click', addLine);
  $('#kalemBody').addEventListener('click', (e) => { const b = e.target.closest('[data-del]'); if (b) { lines.splice(+b.dataset.del, 1); renderLines(); } });
  $('#kalemBody').addEventListener('change', (e) => {
    const s = e.target.closest('[data-f="tip"]'); if (!s) return;
    const l = lines[+s.dataset.i]; l.tip = s.value; l.code = ''; l.name = ''; l.unit = ''; l.depot = s.value === 'Stok' ? 'DP003' : ''; renderLines();
  });
  $('#kalemBody').addEventListener('input', (e) => {
    const f = e.target.closest('[data-f="qty"], [data-f="price"]'); if (!f) return;
    const n = parseNum(f.value); f.classList.toggle('is-invalid', Number.isNaN(n) || n < 0);
    const l = lines[+f.dataset.i]; l[f.dataset.f] = Number.isNaN(n) ? 0 : n;
    $(`[data-tutar="${f.dataset.i}"]`).textContent = fmt2.format((l.qty || 0) * (l.price || 0));
    recalc();
  });
  $('#kalemBody').addEventListener('focusout', (e) => { const f = e.target.closest('[data-f="qty"], [data-f="price"]'); if (f && !f.classList.contains('is-invalid') && f.value.trim()) f.value = fmt2.format(parseNum(f.value)); });

  /* ---------- Hesap ---------- */
  function formRec() {
    return { lines, stopaj: $('#stopaj').value.trim(), borsa: $('#borsa').value.trim(), bagkur: $('#bagkur').value.trim(), fon: $('#fon').value.trim(), yuv: parseNum($('#yuv').value) || 0 };
  }
  function recalc() {
    const c = calc(formRec()), cur = $('#para').value.trim() || 'TRY';
    $('#tMiktar').textContent = fmt2.format(lines.reduce((s, l) => s + (l.qty || 0), 0));
    $('#tTutar').textContent = fmt2.format(c.mal);
    $('#sMal').textContent = money(c.mal, cur); $('#sStopaj').textContent = money(c.stopaj, cur); $('#sBorsa').textContent = money(c.borsa, cur);
    $('#sBagkur').textContent = money(c.bagkur, cur); $('#sFon').textContent = money(c.fon, cur); $('#sKesinti').textContent = money(c.kesinti, cur);
    $('#sNet').textContent = money(c.net, cur); $('#sOdenecek').textContent = money(c.odenecek, cur);
  }
  $('#yuv').addEventListener('input', () => { const n = parseNum($('#yuv').value); $('#yuv').classList.toggle('is-invalid', Number.isNaN(n)); recalc(); });
  $('#yuv').addEventListener('focusout', () => { const n = parseNum($('#yuv').value); if ($('#yuv').value.trim() && !Number.isNaN(n)) $('#yuv').value = fmt2.format(n); });
  $$('#viewForm .input').forEach((el) => el.addEventListener('input', () => el.classList.remove('is-invalid')));

  /* ---------- Kaydet ---------- */
  function validate() {
    const req = [['#isyeri', 'İş Yeri Kodu'], ['#hareket', 'Hareket Kodu'], ['#tarih', 'Belge Tarihi'], ['#cari', 'Hesap Kodu'], ['#para', 'Para Birimi']];
    const miss = req.filter(([s]) => !$(s).value.trim());
    req.forEach(([s]) => $(s).classList.toggle('is-invalid', !$(s).value.trim()));
    if (miss.length) { $(miss[0][0]).focus(); toast('Zorunlu alanları doldurun: ' + miss.map((m) => m[1]).join(', '), 'error'); return false; }
    if ($$('#viewForm [data-lk].is-invalid, #viewForm .input.is-invalid').length) { toast('Hatalı alanları düzeltin', 'error'); return false; }
    const tk = window.TANIM && window.TANIM.tarihKural && window.TANIM.tarihKural('Fatura', $('#tarih').value); if (tk) { $('#tarih').classList.add('is-invalid'); toast(tk, 'error'); return false; }
    if ($('#tarih').value > today()) { $('#tarih').classList.add('is-invalid'); toast('Belge tarihi bugünden sonra olamaz', 'error'); return false; }
    const kur = parseNum($('#kur').value);
    if (!(kur > 0)) { $('#kur').classList.add('is-invalid'); toast('Kur sıfırdan büyük olmalı', 'error'); return false; }
    if (!lines.length) { toast('En az bir kalem ekleyin', 'error'); return false; }
    const bad = lines.findIndex((l) => !l.code || !(l.qty > 0) || !(l.price > 0) || (l.tip === 'Stok' && !l.depot));
    if (bad >= 0) {
      const l = lines[bad], f = !l.code ? 'kod' : (l.tip === 'Stok' && !l.depot) ? 'depo' : !(l.qty > 0) ? 'qty' : 'price';
      const el = $(`#kalemBody [data-${f === 'kod' || f === 'depo' ? 'lk' : 'f'}="${f}"][data-i="${bad}"]`); if (el) { el.classList.add('is-invalid'); el.focus(); }
      toast(`${(bad + 1) * 10} numaralı satırda ${({ kod: 'kod', depo: 'depo', qty: 'miktar', price: 'birim fiyat' })[f]} eksik`, 'error'); return false;
    }
    const yuv = parseNum($('#yuv').value) || 0;
    if (Math.abs(yuv) >= 1) { $('#yuv').classList.add('is-invalid'); toast('Yuvarlatma en fazla ±0,99 olabilir', 'error'); return false; }
    const no = $('#no').value.trim();
    if (no && list.some((x) => x.no === no && x.id !== rec?.id)) { $('#no').classList.add('is-invalid'); toast(`${no} numaralı makbuz zaten var`, 'error'); return false; }
    if (calc(formRec()).odenecek <= 0) { toast('Ödenecek yekün sıfırdan büyük olmalı', 'error'); return false; }
    return true;
  }
  function kaydet(sonraYeni) {
    if (readOnly || !validate()) return false;
    const v = (s) => $(s).value.trim();
    const r = Object.assign(rec || { id: list.reduce((m, x) => Math.max(m, x.id), 0) + 1, durum: 'Hazır', iptalTarih: '' }, {
      isyeri: v('#isyeri'), hareket: v('#hareket'), tarih: v('#tarih'), saat: v('#saat'), seri: v('#seri'), sira: v('#sira'), cari: v('#cari'), para: v('#para'), kur: parseNum(v('#kur')),
      tipi: v('#tipi'), entKod: v('#entKod'), oz1: v('#oz1'), oz2: v('#oz2'), stopaj: v('#stopaj'), borsa: v('#borsa'), bagkur: v('#bagkur'), fon: v('#fon'),
      yuv: parseNum(v('#yuv')) || 0, aciklama: v('#aciklama'), not: $('#not').value.trim(), lines: lines.map((l) => ({ ...l })),
    });
    r.no = v('#no') || r.no || window.MUSTAHSIL.nextNo(list, r.tarih.slice(0, 4));
    if (!r.seri) { r.seri = 'MSB'; r.sira = String(+r.no.slice(7)); }
    const yeni = !rec;
    if (yeni) list.push(r);
    save(list);
    toast(`${r.no} ${yeni ? 'kaydedildi' : 'güncellendi'} · ödenecek ${money(calc(r).odenecek, r.para)}`, 'success');
    if (sonraYeni) return go('?yeni');
    history.replaceState(null, '', `?id=${r.id}`);
    openForm(r, 'duzelt');
    return r.id;
  }
  $('#btnKaydet').addEventListener('click', () => kaydet(false));
  $('#btnKaydetYeni').addEventListener('click', () => { closeMenus(); kaydet(true); });
  $('#btnListe').addEventListener('click', () => go(rec ? `?sec=${rec.id}` : ''));

  function pickVal(sel, val) {
    const el = $(sel), o = optionsOf(el.dataset.lk).find((x) => x.v === val);
    setPicked(el, o || (val ? { v: val, n: '' } : null));
  }
  function openForm(src, mode) {
    $('#viewForm').hidden = false;
    rec = mode === 'duzelt' || mode === 'incele' ? src : null;
    readOnly = mode === 'incele' || (rec && rec.durum !== 'Hazır');
    const base = src || { isyeri: 'ZDTEST', hareket: 'MM-101', tarih: today(), saat: nowTime(), para: 'TRY', kur: 1, tipi: 'Asıl', entKod: 'EMM-01', stopaj: 'STP-2', borsa: 'BRS-02', bagkur: 'BGK-1', fon: 'FON-0', yuv: 0, lines: [] };
    $$('#viewForm .input:not([tabindex="-1"]), #viewForm textarea').forEach((el) => { el.readOnly = readOnly; });
    $$('#viewForm [data-lk-btn]').forEach((b) => (b.disabled = readOnly));
    $('#tipi').disabled = readOnly;
    ['isyeri', 'hareket', 'cari', 'para', 'entKod', 'oz1', 'oz2', 'stopaj', 'borsa', 'bagkur', 'fon'].forEach((k) => pickVal('#' + k, base[k] || ''));
    $('#tarih').value = mode === 'kopya' ? today() : base.tarih; $('#saat').value = mode === 'kopya' ? nowTime() : (base.saat || '');
    $('#no').value = rec ? rec.no : ''; $('#seri').value = rec ? rec.seri : ''; $('#sira').value = rec ? rec.sira : '';
    $('#kur').value = fmt4.format(base.kur || 1); $('#kur').readOnly = readOnly || base.para === 'TRY';
    $('#tipi').value = base.tipi || 'Asıl';
    $('#senaryo').value = 'e-Müstahsil';
    $('#ettn').value = rec ? ettnOf(rec) : ''; $('#ettn').placeholder = rec ? '' : 'Kayıtta verilir';
    $('#durum').value = rec ? rec.durum : 'Hazır'; $('#iptalTarih').value = rec && rec.iptalTarih ? fmtDate(rec.iptalTarih) : '';
    $('#aciklama').value = base.aciklama || ''; $('#not').value = base.not || '';
    $('#yuv').value = base.yuv ? fmt2.format(base.yuv) : '';
    lines = (base.lines || []).map((l) => ({ ...l }));
    renderLines();
    if (!lines.length && !readOnly) addLine();
    $('#btnKaydet').hidden = readOnly; $('#btnKaydetYeni').hidden = readOnly; $('#btnSatir').hidden = readOnly;
    $('#btnKaydet').querySelector('span').textContent = rec ? 'Makbuzu Güncelle' : 'Makbuzu Kaydet';
    const t = rec ? `Makbuz · ${rec.no}` : mode === 'kopya' ? 'Yeni Müstahsil Makbuzu (kopya)' : 'Yeni Müstahsil Makbuzu';
    $('#formTitle').textContent = t; $('#crumbCur').textContent = t; document.title = `${t} · girus`;
    $('#formSub').textContent = rec ? `${URETICI[rec.cari] || rec.cari} · ${fmtDate(rec.tarih)} · ${rec.durum}`
      : 'Üreticiyi ve kalemleri girin; kesintiler ve ödenecek tutar kendiliğinden hesaplanır.';
    $$('#viewForm .form__label.is-required, #viewForm .form__label.mm-req-off').forEach((l) => { l.classList.toggle('is-required', !readOnly); l.classList.toggle('mm-req-off', readOnly); });
    recalc();
    const kilit = rec ? window.EBELGE.kilit('mustahsil', rec) : '';
    window.KARTMODU.kur({ mod: rec && readOnly ? 'incele' : mode, ad: 'Müstahsil makbuzu', form: 'mustahsil.html', liste: 'mustahsil.html', id: rec && rec.id, no: rec && rec.no, kilit, silinmez: kilit,
      idler: [...list].sort((a, b) => b.tarih.localeCompare(a.tarih) || b.no.localeCompare(a.no)).map((x) => x.id), kaydet: () => kaydet(false), sil: () => { list.splice(list.indexOf(rec), 1); save(list); } });
  }
  // ETTN: kayıt kimliğinden türetilen sabit, UUID biçiminde örnek değer
  function ettnOf(r) {
    let x = (r.id * 2654435761) >>> 0 || 1;
    const hex = (len) => { let o = ''; while (o.length < len) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; o += x.toString(16).padStart(8, '0'); } return o.slice(0, len); };
    return `${hex(8)}-${hex(4)}-4${hex(3)}-a${hex(3)}-${hex(12)}`.toUpperCase();
  }

  /* ---------- Yönlendirme ---------- */
  function go(q) { location.search = q; }
  const qs = new URLSearchParams(location.search);
  const byId = (id) => list.find((x) => x.id === +id);
  if (qs.has('yeni')) openForm(null, 'yeni');
  else if (qs.get('id') && byId(qs.get('id'))) openForm(byId(qs.get('id')), qs.get('mod') === 'incele' ? 'incele' : 'duzelt');
  else if (qs.get('kopya') && byId(qs.get('kopya'))) openForm(byId(qs.get('kopya')), 'kopya');
  else return location.replace(location.pathname);

  /* ---------- Kabuk ---------- */
  function closeMenus() { $$('.dropdown.is-open').forEach((d) => d.classList.remove('is-open')); }
  $$('[data-soon]').forEach((b) => b.addEventListener('click', () => { toast(`${b.dataset.soon} · bu ekran prototipte henüz yok`); closeMenus(); }));
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-dropdown]');
    const dd = t && t.closest('.dropdown');
    $$('.dropdown.is-open').forEach((d) => { if (d !== dd && !d.contains(e.target)) d.classList.remove('is-open'); });
    if (dd) t.setAttribute('aria-expanded', String(dd.classList.toggle('is-open')));
  });
  $('#sidebarToggle').addEventListener('click', (e) => {
    const isOpen = $('#app').classList.toggle('is-nav-open');
    e.currentTarget.setAttribute('aria-expanded', String(isOpen));
    e.currentTarget.setAttribute('aria-label', isOpen ? 'Menüyü daralt' : 'Menüyü genişlet');
  });
  const topbar = $('.topbar');
  const sync = () => { if (topbar) document.documentElement.style.setProperty('--topbar-h', topbar.offsetHeight + 'px'); document.documentElement.style.setProperty('--tabs-h', '0px'); };
  sync();
  if (window.ResizeObserver && topbar) new ResizeObserver(sync).observe(topbar);
})();
