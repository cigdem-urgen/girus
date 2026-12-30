/* =========================================================
   girus · İrsaliye İşlemleri (liste)
   Filtrele → irsaliye seç → kalemleri gör → Düzelt / İncele / Kopyala / Sil / Yeni.
   Kayıtlar js/irsaliye-data.js'ten gelir; formda kaydedilenler burada görünür.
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
  const D = window.IRSALIYE;

  let list = D.load();
  let shown = [];
  let selId = null;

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
  const optionsOf = (key) => (key === 'isyeri' ? ISYERI : key === 'stok' ? stokOpts() : []);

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
  function filtered() {
    const ia = $('#isyeriBas').value.trim(), ib = $('#isyeriBit').value.trim();
    const ta = $('#tarihBas').value, tb = $('#tarihBit').value;
    const du = $('#fDurum').value;
    const sa = $('#stokBas').value.trim(), sb = $('#stokBit').value.trim();
    const q = norm($('#listSearch').value.trim());
    return (window.TANIM && window.TANIM.veriSuz ? window.TANIM.veriSuz(list) : list)
      .filter((r) => between(r.isyeri, ia, ib) && between(r.tarih, ta, tb) && (!du || r.durum === du))
      .filter((r) => (!sa && !sb) || r.lines.some((l) => between(l.code, sa, sb)))
      .filter((r) => !q || [r.no, r.cari, D.CARI[r.cari], r.hareket, String(r.id)].some((v) => norm(v).includes(q)))
      .sort((a, b) => (b.tarih.localeCompare(a.tarih)) || b.no.localeCompare(a.no));
  }

  function render() {
    shown = filtered();
    if (!shown.some((r) => r.id === selId)) selId = shown.length ? shown[0].id : null;
    $('#listCount').textContent = `${shown.length} kayıt`;
    $('#listBody').innerHTML = shown.length ? shown.map((r) => `
      <tr data-id="${r.id}" class="${r.id === selId ? 'is-selected' : ''}" tabindex="0" aria-selected="${r.id === selId}">
        <td>${r.id}</td><td>${esc(r.isyeri)}</td><td>${fmtDate(r.tarih)}</td><td>${esc(r.no)}</td><td>${esc(r.hareket)}</td>
        <td>${esc(r.cari)}</td><td title="${esc(D.CARI[r.cari] || '')}">${esc(D.CARI[r.cari] || '')}</td><td>${esc(r.para)}</td>
        <td class="num">${fmt6.format(r.kur)}</td><td class="num">${money(D.total(r), r.para)}</td>
        <td><span class="irs-state irs-state--${r.durum === 'Faturalandı' ? 'done' : 'open'}">${esc(r.durum)}</span></td>
      </tr>`).join('')
      : `<tr class="empty"><td colspan="11"><div class="empty-state"><span class="empty-state__icon"><svg class="ic"><use href="#i-search"/></svg></span><strong>Eşleşen irsaliye yok</strong></div></td></tr>`;
    renderDetail();
  }

  function renderDetail() {
    const r = list.find((x) => x.id === selId);
    ['#btnDuzelt', '#btnIncele', '#btnKopya', '#btnSil'].forEach((s) => ($(s).disabled = !r));
    $('#kalemCount').textContent = r ? `${r.no} · ${r.lines.length} kalem` : '—';
    $('#kalemBody').innerHTML = r ? r.lines.map((l, i) => `
      <tr><td class="num">${(i + 1) * 10}</td><td>${esc(l.depot)}</td><td>${esc(l.code)}</td><td title="${esc(l.name)}">${esc(l.name)}</td><td>${esc(l.unit)}</td>
      <td class="num">${fmt2.format(l.qty)}</td><td class="num">${fmt2.format(l.price)}</td><td class="num">${money(l.qty * l.price, r.para)}</td><td>${esc(r.para)}</td></tr>`).join('')
      : `<tr class="empty"><td colspan="9"><div class="empty-state"><span class="empty-state__icon"><svg class="ic"><use href="#i-file"/></svg></span><strong>İrsaliye seçilmedi</strong></div></td></tr>`;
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
  });

  /* ---------- İşlemler ---------- */
  function open(mode, id) {
    const p = new URLSearchParams();
    if (id) p.set(mode === 'kopya' ? 'kopya' : 'id', id);
    if (mode === 'incele') p.set('mod', 'incele');
    location.href = 'irsaliye-giris.html' + (p.toString() ? '?' + p : '');
  }
  $('#btnYeni').addEventListener('click', () => open('yeni'));
  $('#btnDuzelt').addEventListener('click', () => selId && open('duzelt', selId));
  $('#btnIncele').addEventListener('click', () => selId && open('incele', selId));
  $('#btnKopya').addEventListener('click', () => selId && open('kopya', selId));

  // Sil: iki tık onay; faturalanmış irsaliye silinemez
  const btnSil = $('#btnSil');
  btnSil.addEventListener('click', () => {
    const r = list.find((x) => x.id === selId);
    if (!r) return;
    if (r.durum === 'Faturalandı') return toast('Faturalanmış irsaliye silinemez. Önce faturayı iptal edin.', 'error');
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
    render();
    toast(`${r.no} silindi`, 'success');
  });
  function resetSil() { delete btnSil.dataset.confirm; btnSil.classList.remove('btn--danger'); btnSil.lastChild.textContent = 'Sil'; }

  $('#btnAra').addEventListener('click', () => {
    if ($$('[data-lk].is-invalid').length) return toast('Listede olmayan değerleri düzeltin', 'error');
    render();
    toast(`${shown.length} irsaliye bulundu`);
  });
  $('#btnTemizle').addEventListener('click', () => {
    ['#isyeriBas', '#isyeriBit', '#tarihBas', '#tarihBit', '#stokBas', '#stokBit', '#listSearch'].forEach((s) => { $(s).value = ''; $(s).classList.remove('is-invalid'); });
    $('#fDurum').value = '';
    render();
  });
  $('#listSearch').addEventListener('input', render);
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

  // Formdan dönüşte kaydedilen irsaliye seçili gelsin
  const back = +new URLSearchParams(location.search).get('sec');
  if (back) { selId = back; $('#fDurum').value = ''; }
  render();
})();
