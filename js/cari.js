/* =========================================================
   girus · Cari İzleme — sayfa mantığı
   Bağımlılık yok; düz JavaScript. Cari kartları js/tanim-data.js, bakiyeler js/finans-data.js verir.
   ========================================================= */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fmt2 = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtMoney = (n) => fmt2.format(n || 0);
  // Türkiye kullanımı: simge tutardan sonra
  const money = (n) => fmtMoney(n) + '\u00a0₺';
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = (s) => String(s ?? '').toLocaleLowerCase('tr-TR');

  /* ---------- Örnek veri ---------- */
  // bakiye > 0: cari borçlu (bize borçlu), bakiye < 0: cari alacaklı
  // Cariler cari kart tanımından, bakiyeler finans kayıtlarından gelir
  const T = window.TANIM, N = window.FINANS;
  const CARILER = T.load('cari').map((c) => ({ kod: c.kod, ad: c.ad, ad2: '', bakiye: N.cariTl(c.kod), cep: '', tel1: c.tel || '', tel2: '', mail: c.mail || '', vkn: (c.vkn || '').length === 11 ? '' : c.vkn || '', tckn: (c.vkn || '').length === 11 ? c.vkn : '', kara: !!c.kara, aktif: c.aktif !== false, firma: 'ZDTEST', kart: c }));
  T.load('firmaCari').filter((r) => r.firma !== 'ZDTEST' && r.aktif !== false).forEach((r) => { const c = CARILER.find((x) => x.kod === r.cari); if (c) CARILER.push({ ...c, firma: r.firma, bakiye: 0 }); });
  const telOf = (c) => c.cep || c.tel1 || c.tel2 || '';

  /* ---------- Durum ---------- */
  const st = {
    firma: 'ZDTEST', durum: 'aktif', q: '', bakiye: '', cf: {},
    sort: { key: 'kod', dir: 1 }, page: 1, size: 10, sel: null,
  };

  function filtered(ignoreBakiye = false) {
    const q = norm(st.q).trim();
    let rows = CARILER.filter((c) => c.firma === st.firma)
      .filter((c) => st.durum === 'hepsi' || (st.durum === 'aktif' ? c.aktif : !c.aktif));
    if (q) rows = rows.filter((c) => [c.kod, c.ad, c.ad2, c.vkn, c.tckn, c.mail, c.cep, c.tel1, c.tel2].some((v) => norm(v).includes(q)));
    const cf = st.cf;
    const has = (v, f) => !f || norm(v).includes(norm(f));
    rows = rows.filter((c) => has(c.kod, cf.kod) && has(c.ad + ' ' + c.ad2, cf.ad) && has([c.cep, c.tel1, c.tel2].join(' '), cf.tel)
      && has(c.mail, cf.mail) && has(c.vkn, cf.vkn) && has(c.tckn, cf.tckn)
      && (!cf.kara || String(+c.kara) === cf.kara) && bakiyeMatch(c, cf.bakiye));
    if (!ignoreBakiye) rows = rows.filter((c) => bakiyeMatch(c, st.bakiye));
    return rows;
  }
  function bakiyeMatch(c, f) {
    if (!f) return true;
    if (f === 'borc') return c.bakiye > 0;
    if (f === 'alacak') return c.bakiye < 0;
    return c.bakiye === 0;
  }
  function sorted(rows) {
    const { key, dir } = st.sort;
    const val = (c) => (key === 'tel' ? telOf(c) : c[key]);
    return [...rows].sort((a, b) => {
      const x = val(a), y = val(b);
      if (typeof x === 'number') return (x - y) * dir;
      return String(x).localeCompare(String(y), 'tr', { numeric: true }) * dir;
    });
  }

  /* ---------- Liste ---------- */
  const body = $('#cariBody');
  let view = [];

  function bakiyeCell(n) {
    if (!n) return '<span class="cari-bal cari-bal--zero">0,00</span>';
    const borc = n > 0;
    return `<span class="cari-bal ${borc ? 'cari-bal--borc' : 'cari-bal--alacak'}">${fmtMoney(Math.abs(n))}<i title="${borc ? 'Borçlu' : 'Alacaklı'}">${borc ? 'B' : 'A'}</i></span>`;
  }
  function render() {
    const all = sorted(filtered());
    const pages = Math.max(1, Math.ceil(all.length / st.size));
    st.page = Math.min(st.page, pages);
    view = all.slice((st.page - 1) * st.size, st.page * st.size);

    body.innerHTML = view.length ? view.map((c) => `
      <tr data-kod="${esc(c.kod)}" class="${c.kod === st.sel ? 'is-selected' : ''}${c.aktif ? '' : ' is-passive'}" tabindex="-1">
        <td class="cari-code">${esc(c.kod)}</td>
        <td><div class="cari-name"><b>${esc(c.ad)}</b>${c.kara ? '<span class="cari-badge cari-badge--red" title="Kara listede"><svg class="ic ic--xs"><use href="#i-alert"/></svg>Kara liste</span>' : ''}${c.aktif ? '' : '<span class="cari-badge">Pasif</span>'}</div>${c.ad2 ? `<small>${esc(c.ad2)}</small>` : ''}</td>
        <td class="num">${bakiyeCell(c.bakiye)}</td>
        <td>${telOf(c) ? esc(telOf(c)) : '<span class="cari-empty">—</span>'}</td>
        <td class="cari-mail">${c.mail ? esc(c.mail) : '<span class="cari-empty">—</span>'}</td>
        <td>${c.vkn ? esc(c.vkn) : '<span class="cari-empty">—</span>'}</td>
        <td>${c.tckn ? esc(c.tckn) : '<span class="cari-empty">—</span>'}</td>
        <td class="col-menu"><button type="button" class="row-detail-btn" data-open aria-label="${esc(c.ad)} detayını aç"><span>Detay</span><svg class="ic ic--xs"><use href="#i-chevron-right"/></svg></button></td>
      </tr>`).join('')
      : `<tr class="empty"><td colspan="999"><div class="empty-state"><span class="empty-state__icon"><svg class="ic"><use href="#i-search"/></svg></span><strong>Kayıt bulunamadı</strong><p>Arama veya süzgeçleri değiştirin.</p></div></td></tr>`;

    const from = all.length ? (st.page - 1) * st.size + 1 : 0;
    $('#pagerInfo').textContent = all.length ? `${from}–${from + view.length - 1} / ${all.length} kayıt` : '0 kayıt';
    $('#pgLabel').textContent = `${st.page} / ${pages}`;
    $('#pgPrev').disabled = st.page <= 1;
    $('#pgNext').disabled = st.page >= pages;

    $$('.cari-table thead th[data-sort]').forEach((th) => {
      const on = th.dataset.sort === st.sort.key;
      th.setAttribute('aria-sort', on ? (st.sort.dir > 0 ? 'ascending' : 'descending') : 'none');
    });
    const durum = st.durum;
    $$('#durumSeg [data-durum]').forEach((x) => { st.durum = x.dataset.durum; x.lastElementChild.textContent = filtered().length; });
    st.durum = durum;
    renderKpis();
    renderChip();
  }

  function renderKpis() {
    const rows = filtered(true);
    const borc = rows.filter((c) => c.bakiye > 0), alacak = rows.filter((c) => c.bakiye < 0);
    const sum = (a) => a.reduce((s, c) => s + c.bakiye, 0);
    const net = sum(rows);
    $('#kCount').textContent = rows.length;
    $('#kBorc').textContent = money(sum(borc));
    $('#kBorcN').textContent = `${borc.length} cari`;
    $('#kAlacak').textContent = money(Math.abs(sum(alacak)));
    $('#kAlacakN').textContent = `${alacak.length} cari`;
    $('#kNet').textContent = money(Math.abs(net));
    $('#kNetDir').textContent = net > 0 ? 'Borç bakiyesi' : net < 0 ? 'Alacak bakiyesi' : 'Dengede';
    $$('.cari-kpi[data-bakiye]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.bakiye === st.bakiye)));
  }
  function renderChip() {
    const chip = $('#activeChip');
    const label = { borc: 'Borçlu cariler', alacak: 'Alacaklı cariler' }[st.bakiye];
    chip.hidden = !label;
    if (label) chip.firstElementChild.textContent = label;
  }

  /* ---------- Detay paneli ---------- */
  const drawer = $('#cariDrawer');
  const ACTIONS = [
    { t: 'Hesap', items: ['Hesap Hareket', 'Hesap Özeti', 'Hesap / Risk', 'Risk Grup'] },
    { t: 'Sipariş ve Teklif', items: ['Satış Sipariş', 'Alış Sipariş', 'Satış Teklif', 'Alış Teklif'] },
    { t: 'Stok ve Sevkiyat', items: ['Stok Ekstre', 'Sevk Adres', 'İrsaliyeler'] },
    { t: 'Diğer', items: ['Aktivite'] },
  ];
  const cariOf = (kod) => CARILER.find((c) => c.kod === kod);

  function openDrawer(kod) {
    const c = cariOf(kod);
    if (!c) return;
    st.sel = kod;
    $$('#cariBody tr').forEach((tr) => tr.classList.toggle('is-selected', tr.dataset.kod === kod));
    $('#dName').textContent = c.ad;
    $('#dSub').textContent = [c.kod, c.ad2, c.aktif ? 'Aktif' : 'Pasif'].filter(Boolean).join(' · ');
    const dir = c.bakiye > 0 ? 'Borçlu' : c.bakiye < 0 ? 'Alacaklı' : 'Bakiye yok';
    const row = (l, v, icon) => `<div class="cari-info__row"><span>${icon ? `<svg class="ic ic--xs"><use href="#${icon}"/></svg>` : ''}${l}</span><b>${v ? esc(v) : '<span class="cari-empty">—</span>'}</b></div>`;
    $('#dBody').innerHTML = `
      ${c.kara ? '<p class="cari-alert"><svg class="ic ic--sm"><use href="#i-alert"/></svg>Bu cari kara listede. İşlem yapmadan önce kontrol edin.</p>' : ''}
      <div class="drawer__summary cari-summary">
        <div><span>Bakiye</span><b>${money(Math.abs(c.bakiye))}</b></div>
        <div><span>Durum</span><b class="${c.bakiye > 0 ? 'is-borc' : c.bakiye < 0 ? 'is-alacak' : ''}">${dir}</b></div>
        <div><span>Kara liste</span><b>${c.kara ? 'Evet' : 'Hayır'}</b></div>
      </div>
      <section class="drawer__sec">
        <h3 class="drawer__title">İletişim ve Vergi</h3>
        <div class="cari-info">
          ${row('Cep Tel', c.cep, 'i-phone')}${row('Tel 1', c.tel1, 'i-phone')}${row('Tel 2', c.tel2, 'i-phone')}
          ${row('E-Posta', c.mail, 'i-mail')}${row('Vergi No', c.vkn)}${row('TC Kimlik No', c.tckn)}
        </div>
      </section>
      ${ACTIONS.map((g) => `
      <section class="drawer__sec">
        <h3 class="drawer__title">${g.t}</h3>
        <div class="cari-acts">${g.items.map((a) => `<button type="button" class="btn btn--sm" data-act="${esc(a)}">${esc(a)}</button>`).join('')}</div>
      </section>`).join('')}`;
    const idx = view.findIndex((x) => x.kod === kod);
    $('#dPrev').disabled = idx <= 0;
    $('#dNext').disabled = idx < 0 || idx >= view.length - 1;
    drawer.hidden = false;
    requestAnimationFrame(() => drawer.classList.add('is-open'));
    document.body.classList.add('has-cari-drawer');
  }
  function closeDrawer() {
    drawer.classList.remove('is-open');
    document.body.classList.remove('has-cari-drawer');
    setTimeout(() => { if (!drawer.classList.contains('is-open')) drawer.hidden = true; }, 200);
  }
  function step(d) {
    const idx = view.findIndex((x) => x.kod === st.sel);
    const next = view[idx + d];
    if (next) {
      openDrawer(next.kod);
      $(`#cariBody tr[data-kod="${CSS.escape(next.kod)}"]`)?.scrollIntoView({ block: 'nearest' });
    }
  }
  // Alt ekranlar js/cari-rapor.js içinde: Hesap Hareket, Hesap Özeti, Stok Ekstre…
  function runAction(name, kod) {
    if (window.CariRapor) return window.CariRapor.open(name, kod);
    const c = cariOf(kod);
    toast(`${name} · ${c ? c.kod + ' ' + c.ad : ''} açılacak (prototip)`);
  }

  /* ---------- Olaylar ---------- */
  body.addEventListener('click', (e) => {
    const tr = e.target.closest('tr[data-kod]');
    if (!tr) return;
    openDrawer(tr.dataset.kod);
  });
  // Çift tık: en sık kullanılan işlem olan Hesap Hareket
  body.addEventListener('dblclick', (e) => {
    const tr = e.target.closest('tr[data-kod]');
    if (tr) runAction('Hesap Hareket', tr.dataset.kod);
  });
  $('#dBody').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (b) runAction(b.dataset.act, st.sel);
  });
  $('#dClose').addEventListener('click', closeDrawer);
  $('#dPrev').addEventListener('click', () => step(-1));
  $('#dNext').addEventListener('click', () => step(1));
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, select, textarea')) return;
    if (!$('#reportView').hidden) return;
    if (e.key === 'Escape' && !drawer.hidden) closeDrawer();
    if (!drawer.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); step(e.key === 'ArrowDown' ? 1 : -1); }
    if (!drawer.hidden && e.key === 'Enter' && st.sel) runAction('Hesap Hareket', st.sel);
  });

  $$('.cari-table thead th[data-sort]').forEach((th) => th.addEventListener('click', () => {
    const k = th.dataset.sort;
    st.sort = { key: k, dir: st.sort.key === k ? -st.sort.dir : 1 };
    render();
  }));

  let qTimer;
  $('#cariSearch').addEventListener('input', (e) => {
    clearTimeout(qTimer);
    qTimer = setTimeout(() => { st.q = e.target.value; st.page = 1; render(); }, 120);
  });
  $$('[data-cf]').forEach((el) => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
    st.cf[el.dataset.cf] = el.value; st.page = 1; render();
  }));
  $('#btnColFilter').addEventListener('click', (e) => {
    const row = $('.cari-colfilter');
    row.hidden = !row.hidden;
    e.currentTarget.setAttribute('aria-pressed', String(!row.hidden));
    if (row.hidden) { $$('[data-cf]').forEach((el) => (el.value = '')); st.cf = {}; render(); }
    else row.querySelector('input')?.focus();
  });

  $('#durumSeg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-durum]');
    if (!b) return;
    $$('#durumSeg [data-durum]').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    st.durum = b.dataset.durum; st.page = 1; render();
  });

  $$('.cari-kpi[data-bakiye]').forEach((b) => b.addEventListener('click', () => {
    st.bakiye = st.bakiye === b.dataset.bakiye ? '' : b.dataset.bakiye;
    st.page = 1; render();
  }));
  $('#activeChip button').addEventListener('click', () => { st.bakiye = ''; render(); });

  $('#pageSize').addEventListener('change', (e) => { st.size = Number(e.target.value); st.page = 1; render(); });
  $('#pgPrev').addEventListener('click', () => { st.page--; render(); });
  $('#pgNext').addEventListener('click', () => { st.page++; render(); });

  $('#firmaKodu').innerHTML = T.ops('firma').map((o) => `<option value="${esc(o.v)}">${esc(o.n)}</option>`).join('');
  $('#firmaKodu').addEventListener('change', (e) => { st.firma = e.target.value; st.page = 1; closeDrawer(); render(); });

  $('#btnExport').addEventListener('click', () => {
    const l = sorted(filtered()), O = window.ORTAK;
    if (!l.length) return toast('Aktarılacak cari yok', 'error');
    O.indir('cari-listesi.xlsx', O.xlsx('Cariler', [['Cari Kod', 'Cari Adı', 'Bakiye (TL)', 'Telefon', 'E-Posta', 'Vergi No', 'TC Kimlik No'], ...l.map((c) => [c.kod, c.ad, c.bakiye, telOf(c), c.mail, c.vkn, c.tckn])]));
    toast(`${l.length} cari Excel'e aktarıldı`, 'success');
  });

  /* ---------- Ortak: menüler, sol menü, bildirim ---------- */
  function closeMenus(except) {
    $$('.dropdown.is-open').forEach((d) => {
      if (d === except) return;
      d.classList.remove('is-open');
      d.querySelector('[data-dropdown]')?.setAttribute('aria-expanded', 'false');
    });
  }
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-dropdown]');
    if (trigger) {
      const dd = trigger.closest('.dropdown');
      closeMenus(dd);
      trigger.setAttribute('aria-expanded', String(dd.classList.toggle('is-open')));
      return;
    }
    if (!e.target.closest('.menu')) closeMenus();
  });
  $('#sidebarToggle').addEventListener('click', (e) => {
    const open = $('#app').classList.toggle('is-nav-open');
    e.currentTarget.setAttribute('aria-expanded', String(open));
    e.currentTarget.setAttribute('aria-label', open ? 'Menüyü daralt' : 'Menüyü genişlet');
  });
  const toastEl = $('#toast');
  let toastTimer;
  function toast(msg, kind) {
    toastEl.textContent = msg;
    toastEl.className = 'toast is-visible' + (kind ? ' is-' + kind : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2600);
  }

  // Sabit üst bar yüksekliği (tablo başlığı bunun altında durur)
  const topbar = $('.topbar');
  const syncTop = () => document.documentElement.style.setProperty('--topbar-h', topbar.offsetHeight + 'px');
  syncTop();
  if (window.ResizeObserver) new ResizeObserver(syncTop).observe(topbar);

  // Alt ekranların kullandığı ortak parçalar
  window.CariApp = { CARILER, cariOf, money, fmtMoney, esc, norm, toast, openDrawer, closeDrawer, closeMenus, ACTIONS };

  render();
})();
