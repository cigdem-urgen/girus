/* =========================================================
   girus · Siparişten Toplu Sevk
   Açık satış siparişlerini ara → seç → İrsaliye Oluştur ya da Fatura Oluştur.
   Her seçili sipariş için bir belge oluşur; irsaliyeler İrsaliye İşlemleri'ne,
   faturalar Fatura İşlemleri'ne kaydedilir ve sipariş "Sevk Edildi" olur.
   ========================================================= */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = (s) => String(s ?? '').toLocaleLowerCase('tr-TR');
  const fmt2 = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmt6 = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 6, maximumFractionDigits: 6 });
  const fmtDate = (iso) => (iso ? iso.split('-').reverse().join('.') : '');
  const SYM = { TRY: '₺', USD: '$', EUR: '€' };
  const money = (n, cur = 'TRY') => `${fmt2.format(n || 0)}\u00a0${SYM[cur] || cur}`;
  const IRS = window.IRSALIYE, FT = window.FATURA;
  const CARI = IRS.CARI;
  const KDV = 0.2;
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  /* ---------- Siparişler: js/siparis-data.js ---------- */
  const SP = window.SIPARIS;
  // Kısmi sevk edilen siparişlerin yalnız kalan miktarları listelenir
  const load = () => SP.load().map((r) => (r.durum === 'Açık' ? { ...r, lines: r.lines.filter((l) => SP.kalan(l) > 0).map((l) => ({ ...l, qty: SP.kalan(l), price: Math.round(SP.birimNet(r, l) * 1e6) / 1e6, isk: 0, sevk: 0 })) } : r));

  /* ---------- Listeler ---------- */
  const ISYERI = ((l) => { const T = window.TANIM, y = T && T.isyerleri ? T.isyerleri() : []; return [...y, ...l.filter((x) => !y.some((i) => i.v === x.v))]; })([{ v: 'ZDTEST', n: 'ZD TEST FİRMASI' }, { v: 'UYUM01', n: 'UYUMSOFT MERKEZ' }]);
  const SIP_HAREKET = [{ v: 'SSP-101', n: 'Yurt İçi Satış Siparişi' }, { v: 'SSP-102', n: 'İhracat Siparişi' }, { v: 'SSP-103', n: 'Bayi Siparişi' }];
  const TEMSILCI = [{ v: 'CURGEN', n: 'Çiğdem Ürgen' }, { v: 'AYILMAZ', n: 'Ahmet Yılmaz' }, { v: 'EDEMIR', n: 'Elif Demir' }, { v: 'MKAYA', n: 'Mert Kaya' }];
  const NAKLIYE = [{ v: 'KRG', n: 'Kargo' }, { v: 'KMY', n: 'Kendi Aracımız' }, { v: 'ALC', n: 'Alıcı Teslim Alır' }, { v: 'NKL', n: 'Nakliye Firması' }];
  const NAKLIYECI = [{ v: 'NK001', n: 'Yurtiçi Kargo' }, { v: 'NK002', n: 'Aras Kargo' }, { v: 'NK003', n: 'Demir Lojistik A.Ş.' }];
  const IRS_HAREKET = Object.entries(IRS.HAREKET).filter(([k]) => k !== 'IRS-201').map(([v, n]) => ({ v, n }));
  const FAT_HAREKET = Object.entries(FT.HAREKET).filter(([k]) => FT.tipOf(k) === 'Satış').map(([v, n]) => ({ v, n }));
  const DIZAYN = [{ v: 'DZ-A4', n: 'Matbuu İrsaliye (A4)' }, { v: 'DZ-A5', n: 'Matbuu İrsaliye (A5)' }];

  let list = load();
  let shown = [];
  const sel = new Set();
  let searched = false;
  const open = () => list.filter((r) => r.durum === 'Açık');

  function optionsOf(key) {
    switch (key) {
      case 'isyeri': return ISYERI;
      case 'cari': return Object.entries(CARI).filter(([k]) => k.startsWith('120')).map(([v, n]) => ({ v, n }));
      case 'sipBas': case 'sipBit': return open().map((r) => ({ v: r.no, n: `${CARI[r.cari] || r.cari} · ${fmtDate(r.tarih)}` }));
      case 'hrkBas': case 'hrkBit': return SIP_HAREKET;
      case 'temsilci': return TEMSILCI;
      case 'nakliye': return NAKLIYE;
      case 'nakliyeci': return NAKLIYECI;
      case 'irsHareket': return IRS_HAREKET;
      case 'fatHareket': return FAT_HAREKET;
      case 'dizayn': return DIZAYN;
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
  function pick(i) { const inp = lkInput, o = lkItems[i]; closeList(); setPicked(inp, o); if (inp.closest('[data-daralt]')) search(true); inp.focus(); }
  function setPicked(inp, o) {
    inp.value = o ? o.v : ''; inp.dataset.typed = ''; inp.classList.remove('is-invalid');
    const nm = $(`[data-lk-name="${inp.id}"]`);
    if (nm) nm.value = o ? o.n : '';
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
    const o = optionsOf(inp.dataset.lk).find((x) => norm(x.v) === norm(inp.value.trim()));
    if (o) return setPicked(inp, o);
    inp.classList.add('is-invalid');
    toast(`"${inp.value.trim()}" listede yok`, 'error');
  });
  $$('.page input').forEach((el) => el.addEventListener('input', () => el.classList.remove('is-invalid')));

  /* ---------- Arama ve liste ---------- */
  const between = (v, a, b) => (!a || v >= a) && (!b || v <= b);
  const sums = (r) => {
    const net = r.lines.reduce((s, l) => s + l.qty * l.price, 0);
    return { para: net * (1 + KDV), mal: net * r.kur, kdv: net * r.kur * KDV, top: net * r.kur * (1 + KDV), miktar: r.lines.reduce((s, l) => s + l.qty, 0) };
  };
  function search(silent) {
    const isy = $('#isyeri');
    if (!isy.value.trim()) { isy.classList.add('is-invalid'); isy.focus(); return toast('İşyeri Kodu zorunlu', 'error'); }
    if ($$('#h-ara ~ .form-flow [data-lk].is-invalid').length) return toast('Listede olmayan değerleri düzeltin', 'error');
    list = load();
    const v = (s) => $(s).value.trim();
    shown = open().filter((r) => r.isyeri === v('#isyeri') && (!v('#cari') || r.cari === v('#cari')) && (!v('#temsilci') || r.temsilci === v('#temsilci'))
      && between(r.no, v('#sipBas'), v('#sipBit')) && between(r.tarih, v('#tarihBas'), v('#tarihBit')) && between(r.hareket, v('#hrkBas'), v('#hrkBit')))
      .sort((a, b) => a.tarih.localeCompare(b.tarih) || a.no.localeCompare(b.no));
    [...sel].forEach((id) => { if (!shown.some((r) => r.id === id)) sel.delete(id); });
    searched = true;
    render();
    if (!silent) toast(shown.length ? `${shown.length} açık sipariş bulundu` : 'Açık sipariş bulunamadı');
  }
  function render() {
    const onlySel = $('#sadeceSecili').checked;
    const rows = onlySel ? shown.filter((r) => sel.has(r.id)) : shown;
    $('#listCount').textContent = `${shown.length} sipariş`;
    const empty = (t) => `<tr class="empty"><td colspan="10"><div class="empty-state"><strong>${t}</strong></div></td></tr>`;
    $('#listBody').innerHTML = !searched || !rows.length ? empty(onlySel && searched ? 'Seçili sipariş yok' : 'Kayıt yok')
      : rows.map((r) => {
        const s = sums(r), on = sel.has(r.id), hn = (SIP_HAREKET.find((h) => h.v === r.hareket) || {}).n || '';
        return `<tr data-id="${r.id}" class="${on ? 'is-selected' : ''}">
          <td class="col-check"><input type="checkbox" class="check" data-sel="${r.id}" ${on ? 'checked' : ''} aria-label="${esc(r.no)} seç"></td>
          <td>${esc(r.no)}</td><td>${fmtDate(r.tarih)}</td><td title="${esc(r.cari)} · ${esc(hn)}">${esc(CARI[r.cari] || '')}</td>
          <td>${esc(r.para)}</td><td class="num" title="${esc(r.kurTip)}">${fmt6.format(r.kur)}</td><td class="num">${money(s.para, r.para)}</td>
          <td class="num">${fmt2.format(s.mal)}</td><td class="num">${fmt2.format(s.kdv)}</td><td class="num">${money(s.top)}</td></tr>`;
      }).join('');
    renderSum();
  }
  function renderSum() {
    const picked = shown.filter((r) => sel.has(r.id));
    const t = picked.reduce((a, r) => { const s = sums(r); a.mal += s.mal; a.kdv += s.kdv; a.top += s.top; return a; }, { mal: 0, kdv: 0, top: 0 });
    $('#sumCount').textContent = picked.length ? `${picked.length} sipariş seçili · ${new Set(picked.map((r) => r.cari)).size} cari` : 'Seçili sipariş yok';
    $('#sumMal').textContent = fmt2.format(t.mal);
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
    ['#sipBas', '#sipBit', '#cari', '#tarihBas', '#tarihBit', '#hrkBas', '#hrkBit', '#temsilci'].forEach((s) => { $(s).value = ''; $(s).classList.remove('is-invalid'); const nm = $(`[data-lk-name="${s.slice(1)}"]`); if (nm) nm.value = ''; });
    sel.clear(); $('#ssResult').hidden = true;
    search(true);
  });
  $('#h-ara').closest('.card').addEventListener('keydown', (e) => { if (e.key === 'Enter' && menu.hidden && e.target.matches('.input')) { e.preventDefault(); search(false); } });

  /* ---------- Belge oluştur ---------- */
  function check(kind) {
    const picked = shown.filter((r) => sel.has(r.id));
    if (!picked.length) { toast('Sevk edilecek siparişleri seçin', 'error'); return null; }
    const req = kind === 'irs' ? [['#irsHareket', 'İrsaliye Hareket Tipi'], ['#irsTarih', 'İrsaliye Tarihi']] : [['#fatHareket', 'Fatura Hareket Kodu'], ['#fatTarih', 'Belge Tarihi']];
    const miss = req.filter(([s]) => !$(s).value.trim());
    req.forEach(([s]) => $(s).classList.toggle('is-invalid', !$(s).value.trim()));
    if (miss.length) { $(miss[0][0]).focus(); toast('Zorunlu alanları doldurun: ' + miss.map((m) => m[1]).join(', '), 'error'); return null; }
    if ($$('#h-belge ~ .form-flow [data-lk].is-invalid').length) { toast('Listede olmayan değerleri düzeltin', 'error'); return null; }
    const dateSel = kind === 'irs' ? '#irsTarih' : '#fatTarih';
    const early = picked.find((r) => r.tarih > $(dateSel).value);
    if (early) { $(dateSel).classList.add('is-invalid'); toast(`Belge tarihi sipariş tarihinden önce olamaz (${early.no} · ${fmtDate(early.tarih)})`, 'error'); return null; }
    const noSel = kind === 'irs' ? '#irsNo' : '#fatNo';
    if ($(noSel).value.trim() && picked.length > 1) { $(noSel).classList.add('is-invalid'); toast('Birden çok sipariş seçili; belge numarası boş bırakılmalı (otomatik verilir)', 'error'); return null; }
    return picked;
  }
  function finish(picked, made, kind) {
    const ids = new Set(picked.map((r) => r.id));
    picked.forEach((r) => SP.sevkIsle(SP, r.no, r.lines));
    list = load();
    sel.clear();
    shown = shown.filter((r) => !ids.has(r.id));
    render();
    const res = $('#ssResult'), page = kind === 'irs' ? 'irsaliye.html' : 'fatura.html';
    res.hidden = false;
    res.innerHTML = `<svg class="ic"><use href="#i-check"/></svg><div><b>${made.length} ${kind === 'irs' ? 'irsaliye' : 'fatura'} oluşturuldu${kind === 'irs' && $('#irsYazdir').checked ? ' · yazdırma kuyruğuna gönderildi' : ''}</b><ul>${made.map((d) =>
      `<li><a href="${page}?sec=${d.id}"><b>${esc(d.no)}</b></a> · ${esc(CARI[d.cari] || d.cari)} · sipariş ${esc(d.sip)} · ${money(d.top, d.para)}</li>`).join('')}</ul></div>
      <button class="btn btn--icon btn--sm" type="button" id="ssResultClose" aria-label="Kapat"><svg class="ic ic--sm"><use href="#i-x"/></svg></button>`;
    $('#ssResultClose').addEventListener('click', () => (res.hidden = true));
    toast(`${made.length} ${kind === 'irs' ? 'irsaliye' : 'fatura'} oluşturuldu · ${picked.length} sipariş sevk edildi`, 'success');
  }
  $('#btnIrsaliye').addEventListener('click', () => {
    const picked = check('irs'); if (!picked) return; const tk = window.TANIM && window.TANIM.tarihKural && window.TANIM.tarihKural('İrsaliye', $('#irsTarih').value); if (tk) { $('#irsTarih').classList.add('is-invalid'); return toast(tk, 'error'); }
    const il = (IRS._tam || IRS.load)(); // numara ve kimlik bütün irsaliyelere göre verilir
    const manual = $('#irsNo').value.trim();
    if (manual && il.some((r) => r.no === manual)) { $('#irsNo').classList.add('is-invalid'); return toast(`${manual} numaralı irsaliye zaten var`, 'error'); }
    const y = $('#irsTarih').value.slice(0, 4);
    let max = il.filter((r) => r.no.startsWith('ZDI' + y)).reduce((m, r) => Math.max(m, +r.no.slice(7) || 0), 0);
    let id = il.reduce((m, r) => Math.max(m, r.id), 0);
    const made = picked.map((o) => {
      const rec = { id: ++id, isyeri: o.isyeri, hareket: $('#irsHareket').value.trim(), cari: o.cari, para: o.para, kur: o.kur, durum: 'İrsaliye',
        saat: new Date().toTimeString().slice(0, 5), tarih: $('#irsTarih').value, no: manual || (window.TANIM && window.TANIM.numara && window.TANIM.numara('İrsaliye', 'ZDI', $('#irsTarih').value, il.map((r) => r.no))) || `ZDI${y}${String(++max).padStart(9, '0')}`, km: 'KM01', siparis: o.no,
        lines: o.lines.map((l) => ({ ...l })) };
      il.push(rec);
      return { id: rec.id, no: rec.no, cari: o.cari, sip: o.no, para: o.para, top: sums(o).para };
    });
    IRS.save(il);
    $('#irsNo').value = '';
    finish(picked, made, 'irs');
  });
  $('#btnFatura').addEventListener('click', () => {
    const picked = check('fat'); if (!picked) return; const tk = window.TANIM && window.TANIM.tarihKural && window.TANIM.tarihKural('Fatura', $('#fatTarih').value); if (tk) { $('#fatTarih').classList.add('is-invalid'); return toast(tk, 'error'); }
    const manual = $('#fatNo').value.trim();
    if (manual && (FT._tam || FT.load)().some((r) => r.no === manual)) { $('#fatNo').classList.add('is-invalid'); return toast(`${manual} numaralı fatura zaten var`, 'error'); }
    const made = picked.map((o) => {
      const s = sums(o);
      const rec = FT.add({ no: manual, hareket: $('#fatHareket').value.trim(), tip: 'Satış', tarih: $('#fatTarih').value, vade: $('#fatVade').value || $('#fatTarih').value,
        cari: o.cari, para: o.para, kurTip: o.kurTip, kur: o.kur, kaynak: 'Sipariş', irs: '', siparis: o.no, total: s.para, lines: o.lines.map((l) => ({ ...l })) });
      return { id: rec.id, no: rec.no, cari: o.cari, sip: o.no, para: o.para, top: s.para };
    });
    $('#fatNo').value = '';
    finish(picked, made, 'fat');
  });

  /* ---------- Kabuk ---------- */
  const closeMenus = () => $$('.dropdown.is-open').forEach((d) => d.classList.remove('is-open'));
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

  // Başlangıç: işyeri ZDTEST, belge tarihleri bugün; açık siparişler listelenir
  setPicked($('#isyeri'), ISYERI[0]);
  setPicked($('#irsHareket'), IRS_HAREKET[0]);
  setPicked($('#fatHareket'), FAT_HAREKET[0]);
  setPicked($('#dizayn'), DIZAYN[0]);
  $('#irsTarih').value = today(); $('#fatTarih').value = today();
  search(true);
})();
