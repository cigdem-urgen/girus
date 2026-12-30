/* =========================================================
   girus · Toplu Faturalandırma
   Faturalanmamış irsaliyeleri ara → seç → fatura bilgilerini gir → Fatura Oluştur.
   İrsaliyeler js/irsaliye-data.js'ten gelir (İrsaliye İşlemleri ile aynı kayıtlar);
   faturalanan irsaliye "Faturalandı" olur ve listeden düşer.
   ========================================================= */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = (s) => String(s ?? '').toLocaleLowerCase('tr-TR');
  const fmt2 = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtDate = (iso) => (iso ? iso.split('-').reverse().join('.') : '');
  const parseNum = (v) => { const n = parseFloat(String(v).replace(/\./g, '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
  const SYM = { TRY: '₺', USD: '$', EUR: '€' };
  const money = (n, cur = 'TRY') => `${fmt2.format(n || 0)}\u00a0${SYM[cur] || cur}`;
  const D = window.IRSALIYE;
  const KDV = 0.2;

  /* ---------- Örnek listeler ---------- */
  const ISYERI = ((l) => { const T = window.TANIM, y = T && T.isyerleri ? T.isyerleri() : []; return [...y, ...l.filter((x) => !y.some((i) => i.v === x.v))]; })([{ v: 'ZDTEST', n: 'ZD TEST FİRMASI' }, { v: 'UYUM01', n: 'UYUMSOFT MERKEZ' }]);
  const EFATURA = { '120 1 001': true, '120 1 002': false, '120 1 003': true, '120 1 004': true, '120 1 005': false, '120 1 006': true, '120 1 010': true, '120 2 001': false, '120 3 001': false, '320 1 001': true, '320 1 002': true };
  // Firma Fatura Hareket Kodu listesi (eski ekrandaki "Hareket Kod Listesi")
  const FAT_HAREKET = [
    { v: 'FTS-101', n: 'Satış Faturası', as: 'Satış' }, { v: 'FTS-101-01', n: 'Satış Faturası (İhracat Kayıtlı)', as: 'Satış' },
    { v: 'FTS-101-YTB', n: 'YTB Satış Faturası', as: 'Satış' }, { v: 'FTS-102', n: 'İnternet Satış Faturası', as: 'Satış' },
    { v: 'FTS-103', n: 'Satış Vade Farkı', as: 'Satış' }, { v: 'FTS-104', n: 'Satış Kur Farkı', as: 'Satış' },
    { v: 'FTS-110', n: 'Kapalı Satış Faturası (Kasa)', as: 'Satış', kapali: 'Kasa' },
    { v: 'FTA-201', n: 'Alış Faturası', as: 'Alış' }, { v: 'FTA-202', n: 'Kapalı Alış Faturası (Banka)', as: 'Alış', kapali: 'Banka' },
    { v: 'FTS-105', n: 'Satış İade Faturası', as: 'Satış İade' }, { v: 'FTA-204', n: 'Alış İade Faturası', as: 'Alış İade' },
  ];
  const KAR_MERKEZI = [{ v: 'KM01', n: 'Merkez' }, { v: 'KM02', n: 'Online Satış' }, { v: 'KM03', n: 'Bayi Kanalı' }];
  const KAPALI_HESAP = { Cari: [], Kasa: [{ v: 'KAS01', n: 'Merkez Kasa' }, { v: 'KAS02', n: 'Şube Kasa' }], Banka: [{ v: 'BNK01', n: 'Garanti Bankası' }, { v: 'BNK02', n: 'İş Bankası' }], 'Kredi Kartı': [{ v: 'KK01', n: 'POS · Garanti' }] };
  const ON_FATURA = [{ v: 'GIB2026000123', n: 'Tedarikçi 1 · 6.000,00 ₺' }, { v: 'GIB2026000131', n: 'Tedarikçi 1 · 1.250,00 ₺' }];

  let list = D.load();
  let shown = [];
  const sel = new Set();
  let as = 'Satış';
  let searched = false;

  const asOf = (r) => ({ 'IRS-201': 'Alış', 'IRS-205': 'Alış İade', 'IRS-105': 'Satış İade' }[r.hareket] || 'Satış');
  const sums = (r) => {
    if (r.matrah != null && r.total != null) return { mal: r.matrah, miktar: r.lines.reduce((s, l) => s + l.qty, 0), isk: 0, kdv: r.total - r.matrah, top: r.total };
    const mal = r.lines.reduce((s, l) => s + l.qty * l.price, 0);
    const miktar = r.lines.reduce((s, l) => s + l.qty, 0);
    return { mal, miktar, isk: 0, kdv: mal * KDV, top: mal * (1 + KDV) };
  };
  const open = () => list.filter((r) => r.durum !== 'Faturalandı');

  function optionsOf(key) {
    switch (key) {
      case 'isyeri': return ISYERI;
      case 'cari': return Object.entries(D.CARI).map(([v, n]) => ({ v, n }));
      case 'irsHareket': return Object.entries(D.HAREKET).map(([v, n]) => ({ v, n }));
      case 'irsNo': return open().filter((r) => asOf(r) === as).map((r) => ({ v: r.no, n: `${D.CARI[r.cari] || r.cari} · ${fmtDate(r.tarih)}` }));
      case 'karMerkezi': return KAR_MERKEZI;
      case 'fatHareket': return FAT_HAREKET.filter((h) => h.as === as);
      case 'alisOnFatura': return ON_FATURA;
      case 'kapaliKod': return KAPALI_HESAP[$('#kapaliTip').value] || [];
      default: return [];
    }
  }

  /* ---------- Bildirim ---------- */
  const toastEl = $('#toast');
  function toast(msg, kind) {
    toastEl.textContent = msg;
    toastEl.className = 'toast is-visible' + (kind ? ' is-' + kind : '');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => toastEl.classList.remove('is-visible'), 3200);
  }

  /* ---------- Sarı alanlar ---------- */
  const menu = $('#lkMenu');
  let lkInput = null, lkItems = [], lkActive = 0;
  function openList(input) {
    if (input.disabled || input.readOnly) return;
    const typed = input.dataset.typed === '1' ? norm(input.value.trim()) : '';
    lkItems = optionsOf(input.dataset.lk).filter((o) => !typed || norm(o.v).includes(typed) || norm(o.n).includes(typed));
    if (!lkItems.length) { closeList(); if (!typed) toast('Listede kayıt yok'); return; }
    lkInput = input; lkActive = 0;
    menu.innerHTML = lkItems.map((o, i) => `<button type="button" role="option" data-i="${i}" class="${i ? '' : 'is-active'}"><b>${esc(o.v)}</b><span>${esc(o.n)}</span></button>`).join('');
    const r = input.closest('.input-group').getBoundingClientRect();
    Object.assign(menu.style, { left: `${r.left}px`, top: `${r.bottom + 4}px`, minWidth: `${Math.max(r.width, 280)}px`, display: 'block' });
    menu.hidden = false;
  }
  function closeList() { menu.hidden = true; menu.style.display = ''; lkInput = null; }
  const mark = () => $$('button', menu).forEach((b, i) => { b.classList.toggle('is-active', i === lkActive); if (i === lkActive) b.scrollIntoView({ block: 'nearest' }); });
  function pick(i) {
    const inp = lkInput, o = lkItems[i];
    closeList();
    setPicked(inp, o); if (inp.closest('[data-daralt]')) search(true);
    inp.focus();
  }
  function setPicked(inp, o) {
    inp.value = o ? o.v : ''; inp.dataset.typed = ''; inp.classList.remove('is-invalid');
    const nm = $(`[data-lk-name="${inp.id}"]`);
    if (nm) nm.value = o ? o.n : '';
    afterPick(inp.id, o);
  }
  function afterPick(id, o) {
    if (id === 'fatHareket') applyKapali(o && o.kapali);
  }
  menu.addEventListener('mousedown', (e) => e.preventDefault());
  menu.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) pick(+b.dataset.i); });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lk-btn]');
    if (b) { const inp = document.getElementById(b.dataset.lkBtn); inp.dataset.typed = ''; inp.focus(); openList(inp); return; }
    if (!e.target.closest('#lkMenu')) closeList();
  });
  document.addEventListener('input', (e) => {
    const inp = e.target.closest('[data-lk]');
    if (!inp) return;
    inp.dataset.typed = '1'; inp.classList.remove('is-invalid');
    const nm = $(`[data-lk-name="${inp.id}"]`);
    if (nm) nm.value = '';
    if (inp.value.trim()) openList(inp); else { closeList(); afterPick(inp.id, null); }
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
  // Listede olmayan değer kalmasın; tam yazılan kod seçilmiş sayılır
  document.addEventListener('focusout', (e) => {
    const inp = e.target.closest && e.target.closest('[data-lk]');
    if (!inp || !inp.value.trim() || inp.dataset.typed !== '1') return;
    const o = optionsOf(inp.dataset.lk).find((x) => norm(x.v) === norm(inp.value.trim()));
    if (o) return setPicked(inp, o);
    inp.classList.add('is-invalid');
    toast(`"${inp.value.trim()}" listede yok`, 'error');
  });

  /* ---------- Alış / Satış ---------- */
  function setAs(v) {
    as = v;
    $$('#asSeg [role="radio"]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === v)));
    // Fatura hareket tipi seçilen yöne uymuyorsa temizlenir
    const fh = FAT_HAREKET.find((h) => h.v === $('#fatHareket').value);
    if (fh && fh.as !== v) setPicked($('#fatHareket'), null);
    const onF = $('#alisOnFatura');
    onF.disabled = v !== 'Alış';
    onF.closest('.input-group').querySelector('.input-group__btn').disabled = v !== 'Alış';
    if (v !== 'Alış') onF.value = '';
    onF.title = v !== 'Alış' ? 'Yalnız alış faturalarında kullanılır' : '';
  }
  $('#asSeg').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b && b.dataset.v !== as) { setAs(b.dataset.v); if (searched) search(true); } });

  function applyKapali(tip) {
    const t = $('#kapaliTip'), k = $('#kapaliKod');
    t.disabled = !tip;
    t.value = tip || 'Cari';
    k.disabled = !tip;
    k.closest('.input-group').querySelector('.input-group__btn').disabled = !tip;
    if (!tip) { k.value = ''; k.classList.remove('is-invalid'); }
    k.classList.toggle('req', !!tip);
    $('label[for="kapaliKod"]').classList.toggle('is-required', !!tip);
    if (tip) toast(`Kapalı fatura: ${tip} hesabını seçin`);
  }
  $('#kapaliTip').addEventListener('change', () => { $('#kapaliKod').value = ''; });

  /* ---------- Arama ve liste ---------- */
  const between = (v, a, b) => (!a || v >= a) && (!b || v <= b);
  function search(silent) {
    const isy = $('#isyeri');
    if (!isy.value.trim()) { isy.classList.add('is-invalid'); isy.focus(); return toast('İşyeri Kodu zorunlu', 'error'); }
    if ($$('#h-ara ~ .form-flow [data-lk].is-invalid').length) return toast('Listede olmayan değerleri düzeltin', 'error');
    list = D.load();
    const f = { km: $('#karMerkezi').value.trim(), isy: isy.value.trim(), cari: $('#cari').value.trim(), ta: $('#tarihBas').value, tb: $('#tarihBit').value, hrk: $('#irsHareket').value.trim(), no: $('#irsNo').value.trim() };
    shown = open().filter((r) => r.isyeri === f.isy && asOf(r) === as && (!f.cari || r.cari === f.cari) && between(r.tarih, f.ta, f.tb)
      && (!f.hrk || r.hareket === f.hrk) && (!f.km || r.km === f.km) && (!f.no || r.no === f.no))
      .sort((a, b) => a.tarih.localeCompare(b.tarih) || a.no.localeCompare(b.no));
    [...sel].forEach((id) => { if (!shown.some((r) => r.id === id)) sel.delete(id); });
    searched = true;
    render();
    if (!silent) toast(shown.length ? `${shown.length} faturalanmamış irsaliye bulundu` : 'Faturalanmamış irsaliye bulunamadı');
  }

  function render() {
    const onlySel = $('#sadeceSecili').checked;
    const rows = onlySel ? shown.filter((r) => sel.has(r.id)) : shown;
    $('#listCount').textContent = `${shown.length} irsaliye`;
    const empty = (t) => `<tr class="empty"><td colspan="8"><div class="empty-state"><strong>${t}</strong></div></td></tr>`;
    $('#listBody').innerHTML = !searched ? empty('Kayıt yok')
      : !rows.length ? empty(onlySel ? 'Seçili irsaliye yok' : 'Kayıt yok')
      : rows.map((r) => {
        const s = sums(r), on = sel.has(r.id);
        return `<tr data-id="${r.id}" class="${on ? 'is-selected' : ''}">
          <td class="col-check"><input type="checkbox" class="check" data-sel="${r.id}" ${on ? 'checked' : ''} aria-label="${esc(r.no)} seç"></td>
          <td>${esc(r.no)}</td><td>${fmtDate(r.tarih)}</td><td title="${esc(r.cari)}">${esc(D.CARI[r.cari] || r.cari)}</td>
          <td title="${esc(r.hareket)}">${esc(D.HAREKET[r.hareket] || r.hareket)}</td><td>${EFATURA[r.cari] ? 'Evet' : 'Hayır'}</td>
          <td title="Sevk tarihindeki kur">${esc(r.para)}</td><td class="num">${money(s.top, r.para)}</td></tr>`;
      }).join('');
    renderSum();
  }

  function renderSum() {
    const picked = shown.filter((r) => sel.has(r.id));
    const t = picked.reduce((a, r) => { const s = sums(r); Object.keys(a).forEach((k) => (a[k] += k === 'miktar' ? s[k] : s[k] * (r.kur || 1))); return a; }, { mal: 0, miktar: 0, isk: 0, kdv: 0, top: 0 });
    const caris = new Set(picked.map((r) => r.cari));
    $('#sumCount').textContent = picked.length ? `${picked.length} irsaliye seçili · ${caris.size} cari` : 'Seçili irsaliye yok';
    $('#sumMiktar').textContent = fmt2.format(t.miktar);
    $('#sumMal').textContent = fmt2.format(t.mal);
    $('#sumIsk').textContent = fmt2.format(t.isk);
    $('#sumKdv').textContent = fmt2.format(t.kdv);
    $('#sumTop').textContent = money(t.top);
    const all = $('#selAll');
    all.checked = shown.length > 0 && shown.every((r) => sel.has(r.id));
    all.indeterminate = !all.checked && shown.some((r) => sel.has(r.id));
    all.disabled = !shown.length;
  }

  $('#listBody').addEventListener('click', (e) => {
    const tr = e.target.closest('tr[data-id]');
    if (!tr) return;
    const id = +tr.dataset.id;
    if (sel.has(id)) sel.delete(id); else sel.add(id);
    if ($('#sadeceSecili').checked) return render();
    tr.classList.toggle('is-selected', sel.has(id));
    tr.querySelector('[data-sel]').checked = sel.has(id);
    renderSum();
  });
  $('#selAll').addEventListener('change', (e) => { shown.forEach((r) => (e.target.checked ? sel.add(r.id) : sel.delete(r.id))); render(); });
  $('#sadeceSecili').addEventListener('change', render);
  // Filtre değişince liste kendiliğinden yenilenir
  const filtreKart = $('#h-ara').closest('.card');
  filtreKart.addEventListener('change', () => setTimeout(() => { if (!$$('.is-invalid', filtreKart).length) search(true); }));
  $('#btnTemizle').addEventListener('click', () => {
    ['#cari', '#tarihBas', '#tarihBit', '#irsHareket', '#irsNo', '#karMerkezi'].forEach((s) => { $(s).value = ''; $(s).classList.remove('is-invalid'); const nm = $(`[data-lk-name="${s.slice(1)}"]`); if (nm) nm.value = ''; });
    sel.clear(); $('#tfResult').hidden = true;
    search(true);
  });
  $('.form-flow').addEventListener('keydown', (e) => { if (e.key === 'Enter' && menu.hidden) { e.preventDefault(); search(false); } });

  /* ---------- Dosya Ekleme (Dosya / Link / Path) ----------
     Eklenen dosyalar bu ekranda oluşturulacak faturalara bağlanır. */
  const files = [];
  const fd = { mode: 'dosya', picked: [], src: '', desc: '', valid: '', type: 'Genel', type2: '' };
  const BELGE_TIPI = ['Genel', 'Sözleşme', 'Teklif', 'Fatura', 'Teknik Doküman', 'Diğer'];
  const BELGE_TIPI2 = ['', 'Asıl', 'Kopya', 'Taslak'];
  const dDrawer = $('#dosyaDrawer'), dBody = $('#dosyaBody');
  const me = () => ($('.user__name')?.textContent || 'Kullanıcı').trim();
  const todayIso = () => new Date().toISOString().slice(0, 10);
  const fmtSize = (b) => (b >= 1048576 ? `${fmt2.format(b / 1048576)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
  const MODE = { dosya: ['Dosya Yolu', ''], link: ['Link', 'https://…'], path: ['Path', '\\\\sunucu\\klasör\\dosya.pdf'] };
  function keepDosya() {
    const v = (id) => dBody.querySelector('#' + id);
    if (v('df-src')) fd.src = v('df-src').value;
    if (v('df-desc')) { fd.desc = v('df-desc').value; fd.valid = v('df-valid').value; fd.type = v('df-type').value; fd.type2 = v('df-type2').value; }
  }
  function renderDosya() {
    const m = fd.mode, [lbl, ph] = MODE[m];
    const src = m === 'dosya'
      ? `<label class="dropzone${fd.picked.length ? ' has-file' : ''}" data-drop><input type="file" id="df-file" multiple><svg class="ic"><use href="#i-clip"/></svg><span>${fd.picked.length ? fd.picked.map((f) => `<b>${esc(f.name)}</b> · ${fmtSize(f.size)}`).join('<br>') : 'Dosyaları buraya bırakın ya da <u>seçin</u>'}</span></label>`
      : `<input class="input" id="df-src" value="${esc(fd.src)}" placeholder="${esc(ph)}" autocomplete="off">`;
    const rows = files.map((f, i) => `<tr>
        <td><div class="rp-att-name"><svg class="ic ic--sm"><use href="#${f.kind === 'dosya' ? 'i-clip' : 'i-file'}"/></svg><div><b>${esc(f.name)}</b>${f.desc ? `<small>${esc(f.desc)}</small>` : ''}<small>${esc(f.user)} · ${fmtDate(f.date)}${f.kind === 'dosya' ? ` · ${fmtSize(f.size)}` : ''}</small></div></div></td>
        <td>${esc(f.type)}${f.type2 ? `<small>${esc(f.type2)}</small>` : ''}${f.valid ? `<small>Son: ${fmtDate(f.valid)}</small>` : ''}</td>
        <td><button type="button" class="icon-btn" data-df="del" data-i="${i}" aria-label="Dosyayı sil"><svg class="ic ic--sm"><use href="#i-trash"/></svg></button></td></tr>`).join('');
    dBody.innerHTML = `
      <div class="tabs tf-dosya__tabs" role="tablist" aria-label="Ek türü">${[['dosya', 'Dosya'], ['link', 'Link'], ['path', 'Path']].map(([k, l]) =>
        `<button type="button" class="tab${k === m ? ' is-active' : ''}" role="tab" aria-selected="${k === m}" data-df="mode" data-mode="${k}">${l}</button>`).join('')}</div>
      <div class="form form--drawer" role="tabpanel">
        <label class="form__label is-required" for="${m === 'dosya' ? 'df-file' : 'df-src'}">${lbl}</label>
        <div class="form__fields form__fields--1">${src}</div>
        <label class="form__label" for="df-desc">Açıklama</label>
        <div class="form__fields form__fields--1"><textarea class="textarea" id="df-desc" rows="2">${esc(fd.desc)}</textarea></div>
        <label class="form__label" for="df-valid">Geçerlilik Tarihi</label>
        <div class="form__fields form__fields--1"><input class="input" type="date" id="df-valid" value="${esc(fd.valid)}"></div>
        <label class="form__label" for="df-type">Belge Tipi</label>
        <div class="form__fields">
          <div class="select"><select id="df-type">${BELGE_TIPI.map((x) => `<option${fd.type === x ? ' selected' : ''}>${x}</option>`).join('')}</select></div>
          <div class="select"><select id="df-type2" aria-label="Belge Tipi 2">${BELGE_TIPI2.map((x) => `<option value="${x}"${fd.type2 === x ? ' selected' : ''}>${x || '—'}</option>`).join('')}</select></div>
        </div>
        <span></span>
        <div class="form__fields form__fields--1"><div><button type="button" class="btn btn--blue btn--sm" data-df="add"><svg class="ic ic--sm"><use href="#i-plus"/></svg>Ekle</button></div></div>
      </div>
      <div class="form__group">Ekli dosyalar · ${files.length}</div>
      ${files.length ? `<table class="plan-table rp-att-table"><colgroup><col><col style="width:120px"><col style="width:40px"></colgroup><thead><tr><th>Dosya</th><th>Doküman Tipi</th><th></th></tr></thead><tbody>${rows}</tbody></table>`
        : '<div class="rp-att-empty">Kayıt yok</div>'}`;
    const n = $('#dosyaN'); n.hidden = !files.length; n.textContent = files.length;
  }
  function openDosya() {
    $$('.dropdown.is-open').forEach((d) => d.classList.remove('is-open'));
    renderDosya();
    dDrawer.hidden = false; backdrop.hidden = false;
    requestAnimationFrame(() => { dDrawer.classList.add('is-open'); backdrop.classList.add('is-open'); });
    setTimeout(() => dBody.querySelector('#df-src, [role="tab"][aria-selected="true"]')?.focus(), 220);
  }
  function closeDosya() {
    dDrawer.classList.remove('is-open'); backdrop.classList.remove('is-open');
    setTimeout(() => { dDrawer.hidden = true; if (drawer.hidden) backdrop.hidden = true; }, 200);
  }
  function addDosya() {
    keepDosya();
    const base = { kind: fd.mode, desc: fd.desc.trim(), valid: fd.valid, type: fd.type, type2: fd.type2, user: me(), date: todayIso() };
    let added;
    if (fd.mode === 'dosya') {
      if (!fd.picked.length) return toast('Eklenecek dosyayı seçin', 'error');
      added = fd.picked.map((f) => ({ ...base, name: f.name, size: f.size }));
    } else {
      const v = fd.src.trim(), inp = dBody.querySelector('#df-src');
      if (!v) { inp.classList.add('is-invalid'); inp.focus(); return toast(fd.mode === 'link' ? 'Link adresini girin' : 'Dosya yolunu girin', 'error'); }
      if (fd.mode === 'link' && !/^https?:\/\//i.test(v)) { inp.classList.add('is-invalid'); inp.focus(); return toast('Link http:// ya da https:// ile başlamalı', 'error'); }
      added = [{ ...base, name: v }];
    }
    files.push(...added);
    Object.assign(fd, { picked: [], src: '', desc: '', valid: '', type2: '' });
    renderDosya();
    toast(`${added.length} dosya eklendi`, 'success');
  }
  $$('[data-open-dosya]').forEach((b) => b.addEventListener('click', openDosya));
  $$('[data-close]', dDrawer).forEach((b) => b.addEventListener('click', closeDosya));
  dBody.addEventListener('click', (e) => {
    const b = e.target.closest('[data-df]'); if (!b) return;
    if (b.dataset.df === 'mode') { keepDosya(); fd.mode = b.dataset.mode; renderDosya(); dBody.querySelector('#df-src')?.focus(); }
    else if (b.dataset.df === 'add') addDosya();
    else if (b.dataset.df === 'del') { const f = files.splice(+b.dataset.i, 1)[0]; renderDosya(); toast(`Dosya silindi: ${f.name}`); }
  });
  dBody.addEventListener('change', (e) => { if (e.target.id === 'df-file') { keepDosya(); fd.picked = [...e.target.files].map((f) => ({ name: f.name, size: f.size })); renderDosya(); } });
  dBody.addEventListener('input', (e) => e.target.classList.remove('is-invalid'));
  dBody.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'df-src') { e.preventDefault(); addDosya(); } });
  dBody.addEventListener('dragover', (e) => { const z = e.target.closest('[data-drop]'); if (z) { e.preventDefault(); z.classList.add('is-over'); } });
  dBody.addEventListener('dragleave', (e) => e.target.closest('[data-drop]')?.classList.remove('is-over'));
  dBody.addEventListener('drop', (e) => { const z = e.target.closest('[data-drop]'); if (!z) return; e.preventDefault(); keepDosya(); fd.picked = [...e.dataTransfer.files].map((f) => ({ name: f.name, size: f.size })); renderDosya(); });

  /* ---------- Stok bazında toplam ---------- */
  const backdrop = $('#tfBackdrop'), drawer = $('#stokDrawer');
  function openStok() {
    const picked = shown.filter((r) => sel.has(r.id));
    const src = picked.length ? picked : shown;
    if (!src.length) return toast('Önce irsaliye arayın', 'error');
    const m = new Map();
    src.forEach((r) => r.lines.forEach((l) => {
      const k = l.code;
      const x = m.get(k) || { ...l, qty: 0, mal: 0, irs: new Set() };
      x.qty += l.qty; x.mal += l.qty * l.price; x.irs.add(r.id);
      m.set(k, x);
    }));
    const rows = [...m.values()].sort((a, b) => a.code.localeCompare(b.code));
    $('#stokSub').textContent = `${picked.length ? 'Seçili' : 'Listelenen'} ${src.length} irsaliye · ${rows.length} stok`;
    $('#stokBody').innerHTML = rows.map((x) => `<tr><td>${esc(x.code)}</td><td title="${esc(x.name)}">${esc(x.name)}</td><td>${esc(x.unit)}</td><td class="num">${fmt2.format(x.qty)}</td><td class="num">${x.irs.size}</td><td class="num">${money(x.mal)}</td></tr>`).join('');
    drawer.hidden = false; backdrop.hidden = false;
    requestAnimationFrame(() => { drawer.classList.add('is-open'); backdrop.classList.add('is-open'); });
  }
  function closeStok() {
    drawer.classList.remove('is-open'); backdrop.classList.remove('is-open');
    setTimeout(() => { drawer.hidden = true; backdrop.hidden = true; }, 200);
  }
  $('#btnStok').addEventListener('click', openStok);
  backdrop.addEventListener('click', () => { if (!dDrawer.hidden) closeDosya(); else closeStok(); });
  $$('[data-close]', drawer).forEach((b) => b.addEventListener('click', closeStok));
  document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (!dDrawer.hidden) closeDosya(); else if (!drawer.hidden) closeStok(); });

  /* ---------- Fatura oluştur ---------- */
  let fatSeq = 1;
  const nextFatNo = () => {
    const y = $('#fatTarih').value.slice(0, 4) || '2026';
    return `FTS${y}${String(fatSeq++).padStart(9, '0')}`;
  };
  function create() {
    const picked = shown.filter((r) => sel.has(r.id));
    if (!picked.length) return toast('Faturalanacak irsaliyeleri seçin', 'error');
    const req = [['#fatHareket', 'Fatura Hareket Tipi'], ['#fatTarih', 'Belge Tarihi']];
    if (!$('#kapaliKod').disabled) req.push(['#kapaliKod', 'Kapalı Fat.Hes. Kodu']);
    const miss = req.filter(([s]) => !$(s).value.trim());
    req.forEach(([s]) => $(s).classList.toggle('is-invalid', !$(s).value.trim()));
    if (miss.length) { $(miss[0][0]).focus(); return toast('Zorunlu alanları doldurun: ' + miss.map((m) => m[1]).join(', '), 'error'); }
    if ($$('[data-lk].is-invalid').length) return toast('Listede olmayan değerleri düzeltin', 'error');
    const tooEarly = picked.filter((r) => r.tarih > $('#fatTarih').value);
    if (tooEarly.length) { $('#fatTarih').classList.add('is-invalid'); return toast(`Fatura tarihi irsaliye tarihinden önce olamaz (${tooEarly[0].no} · ${fmtDate(tooEarly[0].tarih)})`, 'error'); }

    const en = (window.TANIM && window.TANIM.tarihKural && window.TANIM.tarihKural('Fatura', $('#fatTarih').value)) || picked.map((r) => D.faturaEngel(r, $('#fatTarih').value)).find(Boolean); if (en) { $('#fatTarih').classList.add('is-invalid'); return toast(en, 'error'); }

    const separate = $('#ayriFatura').checked;
    let groups;
    if (separate) groups = picked.map((r) => [r]);
    else {
      const caris = new Set(picked.map((r) => r.cari)), paras = new Set(picked.map((r) => r.para));
      if (caris.size > 1) return toast(`Seçili irsaliyeler ${caris.size} farklı cariye ait. Tek cari seçin ya da "her irsaliye için ayrı fatura"yı açın.`, 'error');
      if (paras.size > 1) return toast('Seçili irsaliyelerin döviz cinsi farklı; tek faturada birleştirilemez', 'error');
      groups = [picked];
    }
    const manualNo = $('#fatNo').value.trim();
    if (manualNo && groups.length > 1) { $('#fatNo').classList.add('is-invalid'); return toast('Birden çok fatura oluşacak; Fatura No boş bırakılmalı (otomatik verilir)', 'error'); }

    const yuv = parseNum($('#yuvarlama').value);
    const FT = window.FATURA;
    if (manualNo && FT && (FT._tam || FT.load)().some((f) => f.no === manualNo)) { $('#fatNo').classList.add('is-invalid'); return toast(`${manualNo} numaralı fatura zaten var`, 'error'); }
    const hareket = $('#fatHareket').value.trim(), tarih = $('#fatTarih').value, vade = $('#fatVade').value;
    const made = groups.map((g, i) => {
      const top = g.reduce((s, r) => s + sums(r).top, 0) + (i === 0 ? yuv : 0);
      const f = { no: manualNo || '', cari: g[0].cari, para: g[0].para, irs: g.map((r) => r.no), top };
      // Fatura İşlemleri listesine kaydedilir
      if (FT) {
        const rec = FT.add({ no: f.no, hareket, tip: FT.tipOf(hareket), tarih, matrah: g.reduce((s, r) => s + sums(r).mal, 0), vade: (!$('#fatVade').disabled && vade) || g.map((r) => (r.form && r.form.vadeTarihi) || '').sort().pop() || tarih, cari: f.cari, para: f.para, kur: g[0].kur || 1, kaynak: 'İrsaliye', irs: f.irs.join(', '), total: top, files: files.length,
          lines: g.flatMap((r) => r.lines.map((l) => ({ ...l }))) });
        f.no = rec.no; f.id = rec.id;
      } else f.no = f.no || nextFatNo();
      return f;
    });
    // İrsaliyeler faturalandı
    const ids = new Set(picked.map((r) => r.id));
    list = D.load();
    list.forEach((r) => { if (ids.has(r.id)) r.durum = 'Faturalandı'; });
    D.save(list);
    sel.clear();
    $('#fatNo').value = '';
    shown = shown.filter((r) => !ids.has(r.id));
    render();
    const res = $('#tfResult');
    res.hidden = false;
    res.innerHTML = `<svg class="ic"><use href="#i-check"/></svg><div><b>${made.length} fatura oluşturuldu${files.length ? ` · ${files.length} dosya her faturaya eklendi` : ''}</b><ul>${made.map((f) =>
      `<li>${f.id ? `<a href="fatura.html?sec=${f.id}"><b>${esc(f.no)}</b></a>` : `<b>${esc(f.no)}</b>`} · ${esc(D.CARI[f.cari] || f.cari)} · ${f.irs.length} irsaliye (${f.irs.map(esc).join(', ')}) · ${money(f.top, f.para)}</li>`).join('')}</ul></div>
      <button class="btn btn--icon btn--sm" type="button" id="tfResultClose" aria-label="Kapat"><svg class="ic ic--sm"><use href="#i-x"/></svg></button>`;
    $('#tfResultClose').addEventListener('click', () => (res.hidden = true));
    toast(`${made.length} fatura oluşturuldu · ${picked.length} irsaliye faturalandı`, 'success');
    files.length = 0; renderDosya();
  }
  $('#btnOlustur').addEventListener('click', create);

  /* ---------- Kabuk ---------- */
  $$('[data-soon]').forEach((b) => b.addEventListener('click', () => { toast(`${b.dataset.soon} · bu ekran prototipte henüz yok`); $$('.dropdown.is-open').forEach((d) => d.classList.remove('is-open')); }));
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

  // Başlangıç: işyeri varsayılanı ZDTEST, Satış
  setPicked($('#isyeri'), ISYERI[0]);
  setAs('Satış');
  if (window.TANIM && window.TANIM.param && window.TANIM.param('fat.vade') === false) { const v = $('#fatVade'); v.disabled = true; v.title = 'Vade irsaliyeden gelir (modül parametresi)'; }
  applyKapali(null);
  search(true);
})();
