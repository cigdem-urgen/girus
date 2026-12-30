/* =========================================================
   girus · Fatura İşlemleri (liste)
   Filtrele → fatura seç → kalemleri gör → Düzelt / İncele / Kopyala / Sil / Yeni.
   Kayıtlar js/fatura-data.js'ten gelir; fatura formunda ve Toplu Faturalandırma'da
   oluşturulan faturalar burada görünür. Yeni ve Düzelt fatura formunu (index.html) açar.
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
  const money = (n, cur) => `${fmt2.format(n || 0)}\u00a0${SYM[cur] || cur || ''}`;
  const D = window.FATURA;

  let list = D.load();
  let shown = [];
  let selId = null;
  let keepSel = false;
  const STATE = { Taslak: 'open', Onaylandı: 'done', Gönderildi: 'done', İptal: 'cancel' };

  /* ---------- Bildirim ---------- */
  const toastEl = $('#toast');
  function toast(msg, kind) {
    toastEl.textContent = msg;
    toastEl.className = 'toast is-visible' + (kind ? ' is-' + kind : '');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => toastEl.classList.remove('is-visible'), 2600);
  }

  /* ---------- Sarı alan listeleri (filtre) ---------- */
  const ISYERI = ((l) => { const T = window.TANIM, y = T && T.isyerleri ? T.isyerleri() : []; return [...y, ...l.filter((x) => !y.some((i) => i.v === x.v))]; })([{ v: 'ZDTEST', n: 'ZD TEST FİRMASI' }, { v: 'UYUM01', n: 'UYUMSOFT MERKEZ' }, { v: 'UYUM02', n: 'UYUMSOFT ANKARA' }]);
  const stokOpts = () => {
    const m = new Map();
    list.forEach((r) => r.lines.forEach((l) => m.set(l.code, l.name)));
    return [...m].sort((a, b) => a[0].localeCompare(b[0])).map(([v, n]) => ({ v, n }));
  };
  const cariOpts = () => Object.entries(D.CARI).sort((a, b) => a[0].localeCompare(b[0])).map(([v, n]) => ({ v, n }));
  const optionsOf = (key) => (key === 'isyeri' ? ISYERI : key === 'stok' ? stokOpts() : key === 'cari' ? cariOpts() : []);

  const menu = $('#lkMenu');
  let lkInput = null, lkItems = [], lkActive = 0;
  function openList(input) {
    const typed = input.dataset.typed === '1' ? norm(input.value.trim()) : '';
    lkItems = optionsOf(input.dataset.lk).filter((o) => !typed || norm(o.v).includes(typed) || norm(o.n).includes(typed));
    if (!lkItems.length) return closeList();
    lkInput = input; lkActive = 0;
    menu.innerHTML = lkItems.map((o, i) => `<button type="button" role="option" data-i="${i}" class="${i ? '' : 'is-active'}"><b>${esc(o.v)}</b><span>${esc(o.n)}</span></button>`).join('');
    const r = input.closest('.input-group').getBoundingClientRect();
    Object.assign(menu.style, { left: `${r.left}px`, top: `${r.bottom + 4}px`, minWidth: `${Math.max(r.width, 260)}px`, display: 'block' });
    menu.hidden = false;
  }
  function closeList() { menu.hidden = true; menu.style.display = ''; lkInput = null; }
  function pick(i) {
    const inp = lkInput, o = lkItems[i];
    closeList();
    inp.value = o.v; inp.dataset.typed = ''; inp.classList.remove('is-invalid');
    inp.focus();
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
    if (inp.value.trim()) openList(inp); else closeList();
  });
  document.addEventListener('keydown', (e) => {
    const inp = e.target.closest && e.target.closest('[data-lk]');
    if (!inp) return;
    const open = !menu.hidden && lkInput === inp;
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) openList(inp); else { lkActive = (lkActive + 1) % lkItems.length; mark(); } }
    else if (e.key === 'ArrowUp' && open) { e.preventDefault(); lkActive = (lkActive - 1 + lkItems.length) % lkItems.length; mark(); }
    else if (e.key === 'Enter' && open) { e.preventDefault(); pick(lkActive); }
    else if (e.key === 'Escape' && open) closeList();
  });
  const mark = () => $$('button', menu).forEach((b, i) => { b.classList.toggle('is-active', i === lkActive); if (i === lkActive) b.scrollIntoView({ block: 'nearest' }); });
  // Listede olmayan değer kalmasın
  document.addEventListener('focusout', (e) => {
    const inp = e.target.closest && e.target.closest('[data-lk]');
    if (!inp || !inp.value.trim()) return;
    const ok = optionsOf(inp.dataset.lk).some((o) => norm(o.v) === norm(inp.value.trim()));
    inp.classList.toggle('is-invalid', !ok);
    if (!ok) toast(`"${inp.value.trim()}" listede yok`, 'error');
  });

  /* ---------- Liste ---------- */
  const between = (v, a, b) => (!a || v >= a) && (!b || v <= b);
  // Sütun filtreleri: her sütun kendi görünen metninde aranır (ör. Belge Tarihi'nde "12.2026")
  const colText = (r, k) => ({ id: String(r.id), isyeri: r.isyeri, tarih: fmtDate(r.tarih), no: r.no, hareket: r.hareket, cari: r.cari, ad: D.CARI[r.cari] || '',
    para: r.para, kurTip: r.kurTip || '', kur: fmt6.format(r.kur), kaynak: `${r.kaynak || ''} ${r.irs || ''}`, vade: fmtDate(r.vade), top: money(D.total(r), r.para) }[k] ?? '');
  function colFilters() {
    const o = {};
    $$('[data-cf]').forEach((el) => { const v = el.value.trim(); if (v) o[el.dataset.cf] = el.tagName === 'SELECT' ? v : norm(v); });
    $('#btnColClear').hidden = !Object.keys(o).length;
    return o;
  }
  let page = 1;
  const pageSize = () => +$('#pgSize').value;
  function filtered() {
    const ia = $('#isyeriBas').value.trim(), ib = $('#isyeriBit').value.trim();
    const ta = $('#tarihBas').value, tb = $('#tarihBit').value;
    const ca = $('#cariBas').value.trim(), cb = $('#cariBit').value.trim();
    const na = $('#noBas').value.trim(), nb = $('#noBit').value.trim();
    const tip = $('#fTip').value;
    const sa = $('#stokBas').value.trim(), sb = $('#stokBit').value.trim();
    const cf = colFilters();
    return (window.TANIM && window.TANIM.veriSuz ? window.TANIM.veriSuz(list) : list)
      .filter((r) => between(r.isyeri, ia, ib) && between(r.tarih, ta, tb) && between(r.cari, ca, cb) && between(r.no, na, nb) && (!tip || (r.tip || D.tipOf(r.hareket)) === tip))
      .filter((r) => (!sa && !sb) || r.lines.some((l) => between(l.code, sa, sb)))
      .filter((r) => Object.entries(cf).every(([k, q]) => (k === 'durum' ? r.durum === q : norm(colText(r, k)).includes(q))))
      .sort((a, b) => (b.tarih.localeCompare(a.tarih)) || b.no.localeCompare(a.no));
  }

  function render() {
    shown = filtered();
    const pages = Math.max(1, Math.ceil(shown.length / pageSize()));
    const at = shown.findIndex((r) => r.id === selId);
    if (keepSel && at >= 0) page = Math.floor(at / pageSize()) + 1;
    keepSel = false;
    page = Math.min(Math.max(1, page), pages);
    const rows = shown.slice((page - 1) * pageSize(), page * pageSize());
    if (!rows.some((r) => r.id === selId)) selId = rows.length ? rows[0].id : null;
    $('#listCount').textContent = `${shown.length} kayıt`;
    renderPager(pages);
    $('#listBody').innerHTML = rows.length ? rows.map((r) => `
      <tr data-id="${r.id}" class="${r.id === selId ? 'is-selected' : ''}" tabindex="0" aria-selected="${r.id === selId}">
        <td>${r.id}</td><td>${esc(r.isyeri)}</td><td>${fmtDate(r.tarih)}</td><td>${esc(r.no)}</td><td>${esc(r.hareket)}</td>
        <td>${esc(r.cari)}</td><td title="${esc(D.CARI[r.cari] || '')}">${esc(D.CARI[r.cari] || '')}</td><td>${esc(r.para)}</td>
        <td>${esc(r.kurTip || '')}</td><td class="num">${fmt6.format(r.kur)}</td><td title="${esc(r.irs || '')}">${esc(r.kaynak || '')}</td><td>${fmtDate(r.vade)}</td>
        <td class="num">${money(D.total(r), r.para)}</td>
        <td><span class="irs-state irs-state--${STATE[r.durum] || 'open'}">${esc(r.durum)}</span></td>
      </tr>`).join('')
      : `<tr class="empty"><td colspan="14"><div class="empty-state"><strong>Kayıt yok</strong></div></td></tr>`;
    renderDetail();
  }

  function renderPager(pages) {
    const n = shown.length, a = n ? (page - 1) * pageSize() + 1 : 0, b = Math.min(page * pageSize(), n);
    $('#pgInfo').innerHTML = n ? `<b>${a}–${b}</b> / ${n} kayıt` : '0 kayıt';
    $('#pgNav').hidden = pages <= 1;
    $('#pgPrev').disabled = page <= 1;
    $('#pgNext').disabled = page >= pages;
    // Çok sayfada: ilk, son ve bulunulan sayfanın komşuları; araya "…"
    const nums = [...new Set([1, page - 1, page, page + 1, pages])].filter((p) => p >= 1 && p <= pages).sort((x, y) => x - y);
    let html = '', prev = 0;
    nums.forEach((p) => { if (p - prev > 1) html += '<span class="pager__gap">…</span>'; html += `<button type="button" class="pager__num${p === page ? ' is-current' : ''}" data-pg="${p}" ${p === page ? 'aria-current="page"' : ''}>${p}</button>`; prev = p; });
    $('#pgPages').innerHTML = html;
  }
  const goPage = (p) => { page = p; render(); };
  $('#pgPrev').addEventListener('click', () => goPage(page - 1));
  $('#pgNext').addEventListener('click', () => goPage(page + 1));
  $('#pgPages').addEventListener('click', (e) => { const b = e.target.closest('[data-pg]'); if (b) goPage(+b.dataset.pg); });
  $('#pgSize').addEventListener('change', () => { keepSel = true; render(); });
  let cfTimer;
  $$('[data-cf]').forEach((el) => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { clearTimeout(cfTimer); cfTimer = setTimeout(() => { page = 1; render(); }, 150); }));
  $('#btnColClear').addEventListener('click', () => { $$('[data-cf]').forEach((el) => (el.value = '')); page = 1; render(); });

  function renderDetail() {
    const r = list.find((x) => x.id === selId);
    ['#btnDuzelt', '#btnIncele', '#btnKopya', '#btnSil'].forEach((s) => ($(s).disabled = !r));
    $('#kalemCount').textContent = r ? `${r.no} · ${r.lines.length} kalem` : '—';
    $('#kalemBody').innerHTML = r ? r.lines.map((l, i) => `
      <tr><td class="num">${(i + 1) * 10}</td><td>${l.muh ? 'Muhasebe' : 'Stok'}</td><td>${esc(l.depot || '')}</td><td>${esc(l.code)}</td><td title="${esc(l.name)}">${esc(l.name)}</td><td>${esc(l.unit)}</td>
      <td class="num">${fmt2.format(l.qty)}</td><td class="num">${fmt2.format(l.price)}</td><td class="num">${money((l.mal || l.qty * l.price), r.para)}</td><td>${esc(r.para)}</td></tr>`).join('')
      : `<tr class="empty"><td colspan="10"><div class="empty-state"><strong>Fatura seçilmedi</strong></div></td></tr>`;
  }

  function select(id) {
    selId = id;
    $$('#listBody tr[data-id]').forEach((tr) => {
      const on = +tr.dataset.id === id;
      tr.classList.toggle('is-selected', on);
      tr.setAttribute('aria-selected', String(on));
    });
    renderDetail();
  }

  $('#listBody').addEventListener('click', (e) => { const tr = e.target.closest('tr[data-id]'); if (tr) select(+tr.dataset.id); });
  $('#listBody').addEventListener('dblclick', (e) => { const tr = e.target.closest('tr[data-id]'); if (tr) open('duzelt', +tr.dataset.id); });
  $('#listBody').addEventListener('keydown', (e) => {
    const tr = e.target.closest('tr[data-id]');
    if (!tr) return;
    if (e.key === 'Enter') return open('duzelt', +tr.dataset.id);
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const n = e.key === 'ArrowDown' ? tr.nextElementSibling : tr.previousElementSibling;
    if (n && n.dataset.id) { select(+n.dataset.id); n.focus(); }
    else if (!n && e.key === 'ArrowDown' && !$('#pgNext').disabled) { goPage(page + 1); $('#listBody tr[data-id]')?.focus(); }
    else if (!n && e.key === 'ArrowUp' && !$('#pgPrev').disabled) { goPage(page - 1); const t = $$('#listBody tr[data-id]').pop(); if (t) { select(+t.dataset.id); t.focus(); } }
  });

  /* ---------- İşlemler ---------- */
  function open(mode, id) {
    const p = new URLSearchParams();
    if (id) p.set(mode === 'kopya' ? 'kopya' : 'id', id);
    if (mode === 'incele') p.set('mod', 'incele');
    location.href = 'index.html' + (p.toString() ? '?' + p : '');
  }
  $('#btnYeni').addEventListener('click', () => open('yeni'));
  $('#btnDuzelt').addEventListener('click', () => selId && open('duzelt', selId));
  $('#btnIncele').addEventListener('click', () => selId && open('incele', selId));
  $('#btnKopya').addEventListener('click', () => selId && open('kopya', selId));

  // Sil: iki tık onay; onaylanmış ya da gönderilmiş fatura silinemez
  const btnSil = $('#btnSil');
  btnSil.addEventListener('click', () => {
    const r = list.find((x) => x.id === selId);
    if (!r) return;
    if (r.durum === 'Gönderildi' || r.durum === 'Onaylandı') return toast(`${r.durum === 'Gönderildi' ? 'e-Fatura olarak gönderilmiş' : 'Onaylanmış'} fatura silinemez. Fatura İptal ekranını kullanın.`, 'error');
    if (btnSil.dataset.confirm !== String(r.id)) {
      btnSil.dataset.confirm = String(r.id);
      btnSil.classList.add('btn--danger');
      btnSil.lastChild.textContent = 'Silmeyi onayla';
      clearTimeout(btnSil.t);
      btnSil.t = setTimeout(resetSil, 3000);
      return toast(`${r.no} silinecek. Onaylamak için tekrar tıklayın.`);
    }
    resetSil();
    list = list.filter((x) => x.id !== r.id);
    D.save(list);
    // İrsaliyeden gelen fatura silinince irsaliyeler yeniden faturalanabilir olur
    if (r.irs && window.IRSALIYE) {
      const nos = String(r.irs).split(/,\s*/), il = window.IRSALIYE.load();
      il.forEach((x) => { if (nos.includes(x.no)) x.durum = 'İrsaliye'; });
      window.IRSALIYE.save(il);
    }
    render();
    toast(`${r.no} silindi`, 'success');
  });
  function resetSil() { delete btnSil.dataset.confirm; btnSil.classList.remove('btn--danger'); btnSil.lastChild.textContent = 'Sil'; }

  $('#btnAra').addEventListener('click', () => {
    if ($$('[data-lk].is-invalid').length) return toast('Listede olmayan değerleri düzeltin', 'error');
    page = 1; render();
    toast(`${shown.length} fatura bulundu`);
  });
  $('#btnTemizle').addEventListener('click', () => {
    ['#isyeriBas', '#isyeriBit', '#cariBas', '#cariBit', '#tarihBas', '#tarihBit', '#noBas', '#noBit', '#stokBas', '#stokBit'].forEach((s) => { $(s).value = ''; $(s).classList.remove('is-invalid'); });
    $('#fTip').value = '';
    $$('[data-cf]').forEach((el) => (el.value = ''));
    page = 1; render();
  });
  $('#page').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.closest('.form-flow') && !e.target.closest('[data-lk]')) $('#btnAra').click(); });

  /* ---------- Kabuk: menü ve açılır menüler ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-dropdown]');
    const dd = t && t.closest('.dropdown');
    $$('.dropdown.is-open').forEach((d) => { if (d !== dd && !d.contains(e.target)) d.classList.remove('is-open'); });
    if (dd) t.setAttribute('aria-expanded', String(dd.classList.toggle('is-open')));
  });
  $('#sidebarToggle').addEventListener('click', (e) => {
    const open = $('#app').classList.toggle('is-nav-open');
    e.currentTarget.setAttribute('aria-expanded', String(open));
    e.currentTarget.setAttribute('aria-label', open ? 'Menüyü daralt' : 'Menüyü genişlet');
  });
  const topbar = $('.topbar');
  const sync = () => { if (topbar) document.documentElement.style.setProperty('--topbar-h', topbar.offsetHeight + 'px'); document.documentElement.style.setProperty('--tabs-h', '0px'); };
  sync();
  if (window.ResizeObserver && topbar) new ResizeObserver(sync).observe(topbar);

  // Formdan ya da Toplu Faturalandırma'dan dönüşte ilgili fatura seçili gelsin
  const back = +new URLSearchParams(location.search).get('sec');
  if (back) { selId = back; keepSel = true; }
  render();
})();
