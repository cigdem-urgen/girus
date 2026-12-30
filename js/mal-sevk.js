/* =========================================================
   girus · Mal Sevk/Kabul İşlemleri
   1) Sipariş Bilgileri → Sipariş Detay Ara → Sevk Hareketleri panelinden satır seç → listeye taşı
      ya da Barkodla Ara ile okutarak ekle; seri takipli satırlara Seri Bilgileri gir.
   2) Listedeki satırlardan irsaliye, fatura ya da stok hareketi oluştur.
   3) Sevk adresi, araç ve şoför bilgisi.
   Veriler prototip örneğidir.
   ========================================================= */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = (s) => String(s ?? '').toLocaleLowerCase('tr-TR');
  const fmtQ = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const q = (n) => fmtQ.format(n || 0);
  const fmtDate = (iso) => (iso ? iso.split('-').reverse().join('.') : '');
  const parseNum = (v) => { const n = parseFloat(String(v).replace(/\./g, '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
  const TODAY = window.ORTAK.today(), SIP = { Satış: window.SIPARIS, Alış: window.ALISSIPARIS };

  /* ---------- Örnek veriler ---------- */
  const CARI = window.IRSALIYE.CARI;
  const DEPO = Object.fromEntries(window.EBELGE.DEPOLAR.map((d) => [d.v, d.n]));
  // Satış ve satınalma siparişlerinin satırları (js/siparis-data.js). Seri takibi: kolye-küpe setleri
  let sayac = 0;
  const ORDERS = Object.entries(SIP).flatMap(([as, D]) => D.load().filter((r) => r.isyeri === 'ZDTEST').flatMap((r) => r.lines.map((l, i) => {
    const k = window.STOK.KART.find((x) => x.v === l.code), depo = k ? l.depot || r.depo || 'DP001' : '';
    return { id: ++sayac, as, cari: r.cari, sipNo: r.no, sipTarih: r.tarih, sira: (i + 1) * 10, teslim: r.teslim || '', musSipNo: r.karsiNo || '', tip: k ? 'Stok' : 'Hizmet', kod: l.code, ad: l.name, manuel: '', carpan: l.carpan, birim: l.unit, miktar: l.qty, kalan: D.kalan(l), depo, depoMik: k ? window.STOK.mevcut(l.code, depo) / (+l.carpan || 1) : null, barkod: k ? k.barkod : '', seri: as === 'Satış' && l.code === 'SET-001', para: r.para, kur: r.kur, price: D.birimNet(r, l) };
  })));
  const ADRESLER = {
    '120 1 001': [
      { v: 'MERKEZ', n: 'Moda Cad. No:12, Kadıköy', a: ['Caferağa Mah. Moda Cad. No:12', 'Kat 3', ''], ulke: 'TR', il: 'İstanbul', ilce: 'Kadıköy', posta: '34710' },
      { v: 'DEPO', n: 'İkitelli OSB, Başakşehir', a: ['İkitelli OSB Mah. Atatürk Bulv.', 'Blok B No:44', ''], ulke: 'TR', il: 'İstanbul', ilce: 'Başakşehir', posta: '34490' },
    ],
  };
  const ARACLAR = [
    { v: '34 ABC 123', n: 'Kamyonet · Ford Transit', sofor: 'Mehmet', soyad: 'Kaya', tckn: '10000000146', gsm: '0532 000 11 22', dorse: '' },
    { v: '34 TIR 45', n: 'Çekici · Mercedes Actros', sofor: 'Ali', soyad: 'Demir', tckn: '20000000282', gsm: '0533 000 33 44', dorse: '34 DRS 45' },
  ];
  const opts = (o) => Object.entries(o).map(([v, n]) => ({ v, n }));
  const LK = {
    isyeri: [{ v: 'ZDTEST', n: 'ZD TEST FİRMASI' }, { v: 'MERKEZ', n: 'MERKEZ İŞYERİ' }],
    cari: opts(CARI),
    siparis: () => {
      const as = curAs(), cari = $('#cari').value.trim();
      const seen = new Map();
      ORDERS.filter((o) => o.as === as && (!cari || o.cari === cari)).forEach((o) => seen.set(o.sipNo, { v: o.sipNo, n: `${CARI[o.cari]} · ${fmtDate(o.sipTarih)}` }));
      return [...seen.values()];
    },
    irsTur: [{ v: 'SEVK', n: 'Sevk İrsaliyesi' }, { v: 'IADE', n: 'İade İrsaliyesi' }, { v: 'ALIS', n: 'Alış İrsaliyesi' }],
    fatTur: [{ v: 'SAT', n: 'Satış Faturası' }, { v: 'IAD', n: 'İade Faturası' }, { v: 'ALF', n: 'Alış Faturası' }],
    dizayn: [{ v: 'DZN-IRS', n: 'Standart İrsaliye' }, { v: 'DZN-FAT', n: 'Standart Fatura' }, { v: 'DZN-STK', n: 'Stok Fişi' }],
    entegrasyon: [{ v: '600.01', n: 'Yurt İçi Satışlar' }, { v: '153.01', n: 'Ticari Mallar' }],
    kapaliKod: [{ v: 'KS001', n: 'Merkez Kasa' }, { v: 'BN001', n: 'Banka TL Hesabı' }, { v: 'KK001', n: 'POS Hesabı' }],
    kartEntegre: [{ v: '108.01', n: 'Kredi Kartı Alacakları' }],
    onIrs: [{ v: 'AOI2026000000004', n: 'Tedarikçi 1 · 03.12.2026' }],
    onFat: [{ v: 'AOF2026000000002', n: 'Tedarikçi 1 · 04.12.2026' }],
    hrkTur: [{ v: 'SVK', n: 'Sevk Çıkışı' }, { v: 'TRF', n: 'Depolar Arası Transfer' }, { v: 'GRS', n: 'Alış Girişi' }],
    depo: opts(DEPO),
    sevkAdresTip: () => {
      const c = $('#sevkCari').value.trim() || rowCari() || $('#cari').value.trim();
      return ADRESLER[c] || (c ? [{ v: 'MERKEZ', n: 'Merkez adres', a: ['', '', ''] }] : []);
    },
    ulke: [{ v: 'TR', n: 'Türkiye' }, { v: 'DE', n: 'Almanya' }],
    il: [{ v: 'İstanbul', n: '34' }, { v: 'Ankara', n: '06' }, { v: 'İzmir', n: '35' }],
    ilce: [{ v: 'Kadıköy', n: 'İstanbul' }, { v: 'Başakşehir', n: 'İstanbul' }, { v: 'Beşiktaş', n: 'İstanbul' }],
    arac: ARACLAR,
    sofor: ARACLAR.map((a) => ({ v: a.sofor, n: `${a.soyad} · ${a.v}`, arac: a })),
    parti: [{ v: 'P2026-11', n: 'Kasım 2026 partisi' }, { v: 'P2026-12', n: 'Aralık 2026 partisi' }],
    ozellik: [{ v: 'ALTIN', n: 'Altın rengi' }, { v: 'GUMUS', n: 'Gümüş rengi' }, { v: 'STD', n: 'Standart' }],
  };
  const optionsOf = (key) => (typeof LK[key] === 'function' ? LK[key]() : LK[key] || []);

  /* ---------- Durum ---------- */
  let rows = [];          // sevk listesindeki satırlar: sipariş satırı + sevk, seriler
  let giris = 0;
  const done = {};        // oluşturulan belgeler
  const curAs = () => $('#asSeg [aria-checked="true"]').dataset.v;
  const rowCari = () => (rows[0] ? rows[0].cari : '');
  const lineOf = (id) => ORDERS.find((o) => o.id === id);

  /* ---------- Bildirim ---------- */
  const toastEl = $('#toast');
  function toast(msg, kind) {
    toastEl.textContent = msg;
    toastEl.className = 'toast is-visible' + (kind ? ' is-' + kind : '');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => toastEl.classList.remove('is-visible'), 3000);
  }

  /* ---------- Sekmeler ---------- */
  const tabs = $$('[data-tab]');
  function showTab(name) {
    tabs.forEach((t) => {
      const on = t.dataset.tab === name;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    if (name === 'olustur') renderStrip();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => showTab(t.dataset.tab));
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      n.focus(); showTab(n.dataset.tab);
    });
  });

  /* ---------- Sarı alan listeleri ---------- */
  const menu = $('#lkMenu');
  let lkInput = null, lkItems = [], lkActive = 0, lkOnPick = null;
  function openList(input, items, onPick) {
    lkInput = input; lkItems = items; lkActive = 0; lkOnPick = onPick;
    if (!items.length) { closeList(); toast('Listede kayıt yok'); return; }
    menu.innerHTML = items.map((o, i) => `<button type="button" role="option" data-i="${i}" class="${i === 0 ? 'is-active' : ''}"><b>${esc(o.v)}</b><span>${esc(o.n || '')}</span></button>`).join('');
    const r = input.closest('.input-group').getBoundingClientRect();
    menu.style.left = `${r.left}px`;
    menu.style.top = `${r.bottom + 4}px`;
    menu.style.minWidth = `${Math.max(r.width, 260)}px`;
    menu.hidden = false;
    menu.style.display = 'block';
    input.setAttribute('aria-expanded', 'true');
  }
  function closeList() {
    menu.hidden = true; menu.style.display = '';
    if (lkInput) lkInput.setAttribute('aria-expanded', 'false');
    lkInput = null;
  }
  function moveActive(d) {
    lkActive = (lkActive + d + lkItems.length) % lkItems.length;
    $$('button', menu).forEach((b, i) => b.classList.toggle('is-active', i === lkActive));
    $$('button', menu)[lkActive].scrollIntoView({ block: 'nearest' });
  }
  menu.addEventListener('mousedown', (e) => e.preventDefault());
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]');
    if (b && lkOnPick) { const o = lkItems[+b.dataset.i], inp = lkInput; closeList(); lkOnPick(o, inp); }
  });
  function lookupOpen(input) {
    const key = input.dataset.lk;
    const typed = norm(input.value.trim());
    let items = optionsOf(key);
    if (typed && document.activeElement === input && input.dataset.typed === '1') items = items.filter((o) => norm(o.v).includes(typed) || norm(o.n).includes(typed));
    openList(input, items, (o, inp) => pick(inp, o));
  }
  function pick(input, o) {
    input.value = o.v;
    input.classList.remove('is-invalid');
    input.dataset.typed = '';
    const nm = $(`[data-lk-name="${input.id}"]`);
    if (nm) nm.value = o.n || '';
    input.dataset.picked = o.v;
    onPick(input.id, o);
    input.focus();
  }
  function setVal(id, v) { const el = document.getElementById(id); if (el) { el.value = v ?? ''; el.classList.remove('is-invalid'); } }
  function onPick(id, o) {
    switch (id) {
      case 'cari':
        if (!$('#sevkCari').value) { setVal('sevkCari', o.v); setVal('sevkCariAdi', o.n); }
        break;
      case 'sevkTip': fillAddress(o); break;
      case 'sevkAdresStk': setVal('sevkAdres2Stk', o.a ? o.a[1] : ''); setVal('sevkAdres3Stk', o.a ? o.a[2] : ''); break;
      case 'arac': setVal('sofor', o.sofor); setVal('soforSoyad', o.soyad); setVal('soforTckn', o.tckn); setVal('gsm', o.gsm); setVal('dorse', o.dorse); break;
      case 'sofor': if (o.arac) { setVal('soforSoyad', o.arac.soyad); setVal('soforTckn', o.arac.tckn); setVal('gsm', o.arac.gsm); } break;
      default:
    }
  }
  function fillAddress(o) {
    if (!o.a) return;
    setVal('sevkAdres1', o.a[0]); setVal('sevkAdres2', o.a[1]); setVal('sevkAdres3', o.a[2]);
    setVal('sevkUlke', o.ulke || ''); setVal('sevkIl', o.il || ''); setVal('sevkIlce', o.ilce || ''); setVal('sevkPosta', o.posta || '');
    // Stok hareketi kartındaki sevk adresi boşsa aynı adresi kullan
    if (!$('#sevkAdresStk').value) { setVal('sevkAdresStk', o.v); setVal('sevkAdres2Stk', o.a[1]); setVal('sevkAdres3Stk', o.a[2]); }
  }
  // Yazarak arama, ↓ ile liste, ayrılırken listede olma kontrolü
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lk-btn]');
    if (b) { const inp = document.getElementById(b.dataset.lkBtn); inp.dataset.typed = ''; inp.focus(); lookupOpen(inp); return; }
    if (!e.target.closest('#lkMenu')) closeList();
  });
  document.addEventListener('input', (e) => {
    const inp = e.target.closest('[data-lk]');
    if (!inp) return;
    inp.dataset.typed = '1';
    inp.classList.remove('is-invalid');
    const nm = $(`[data-lk-name="${inp.id}"]`);
    if (nm) nm.value = '';
    if (inp.value.trim()) lookupOpen(inp); else closeList();
  });
  document.addEventListener('keydown', (e) => {
    const inp = e.target.closest('[data-lk]');
    if (!inp) return;
    const open = !menu.hidden && lkInput === inp;
    if (e.key === 'ArrowDown') { e.preventDefault(); open ? moveActive(1) : lookupOpen(inp); }
    else if (e.key === 'ArrowUp' && open) { e.preventDefault(); moveActive(-1); }
    else if (e.key === 'Enter' && open) { e.preventDefault(); const o = lkItems[lkActive]; closeList(); pick(inp, o); }
    else if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); closeList(); }
  }, true);
  document.addEventListener('focusout', (e) => {
    const inp = e.target.closest('[data-lk]');
    if (!inp) return;
    setTimeout(() => {
      if (lkInput === inp && document.activeElement !== inp) closeList();
      validateLookup(inp);
    }, 120);
  });
  function validateLookup(inp) {
    const v = inp.value.trim();
    if (!v || inp.classList.contains('input--blue')) return true;
    const hit = optionsOf(inp.dataset.lk).find((o) => norm(o.v) === norm(v));
    if (hit) {
      if (inp.value !== hit.v) inp.value = hit.v;
      const nm = $(`[data-lk-name="${inp.id}"]`);
      if (nm && !nm.value) nm.value = hit.n || '';
      if (inp.dataset.picked !== hit.v) { inp.dataset.picked = hit.v; onPick(inp.id, hit); }
      return true;
    }
    inp.classList.add('is-invalid');
    const label = $(`label[for="${inp.id}"]`)?.textContent || 'Alan';
    toast(`${label}: “${v}” listede yok`, 'error');
    return false;
  }

  /* ---------- Alış / Satış ---------- */
  $('#asSeg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-v]');
    if (!b) return;
    $$('#asSeg [data-v]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    syncAlis();
  });
  // Alış ön irsaliye / ön fatura yalnız alış işleminde kullanılır
  function syncAlis() {
    const alis = curAs() === 'Alış';
    ['alisOnIrs', 'alisOnFat'].forEach((id) => {
      const inp = document.getElementById(id);
      inp.disabled = !alis;
      if (!alis) inp.value = '';
      $(`[data-lk-btn="${id}"]`).disabled = !alis;
      inp.closest('.frow').title = alis ? '' : 'Yalnız alış işlemlerinde kullanılır';
    });
  }

  /* ---------- Sevk satırları ---------- */
  const body = $('#msBody');
  function seriPill(r) {
    if (!r.seri) return '<span class="cari-empty">—</span>';
    const n = r.seriler.length, need = r.sevk;
    const cls = need && n === need ? 'ok' : n ? 'part' : 'none';
    return `<button type="button" class="ms-seri-pill ms-seri-pill--${cls}" data-seri="${r.id}" title="Seri bilgilerini aç">${n} / ${q(need).replace(/,00$/, '')}</button>`;
  }
  function render() {
    if (!rows.length) {
      body.innerHTML = `<tr class="empty"><td colspan="13"><div class="empty-state"><span class="empty-state__icon"><svg class="ic"><use href="#i-truck"/></svg></span><strong>Henüz satır yok</strong><p>Yukarıdan sipariş arayın ya da barkod okutun.</p></div></td></tr>`;
    } else {
      body.innerHTML = rows.map((r, i) => `
        <tr data-id="${r.id}">
          <td class="num">${(i + 1) * 10}</td>
          <td>${esc(r.sipNo)}<small class="ms-sub">${esc(CARI[r.cari])}</small></td>
          <td><span class="rep-badge rep-badge--${r.tip === 'Hizmet' ? 'gray' : 'blue'}">${r.tip}</span></td>
          <td>${esc(r.kod)}</td>
          <td class="ms-name">${esc(r.ad)}${r.manuel ? `<small class="ms-sub">${esc(r.manuel)}</small>` : ''}</td>
          <td>${esc(r.birim)}</td>
          <td>${fmtDate(r.teslim)}</td>
          <td class="num">${q(r.miktar)}</td>
          <td class="num">${q(r.kalan)}</td>
          <td class="num">${r.depoMik == null ? '<span class="cari-empty">—</span>' : `<span class="${r.depoMik < r.sevk && r.as === 'Satış' ? 'ms-warn' : ''}">${q(r.depoMik)}</span>`}</td>
          <td><input class="cell-input num" data-sevk="${r.id}" value="${q(r.sevk)}" inputmode="decimal" aria-label="${esc(r.kod)} sevk miktarı"></td>
          <td>${seriPill(r)}</td>
          <td><button type="button" class="btn btn--icon btn--sm ms-del" data-del="${r.id}" aria-label="${esc(r.kod)} satırını çıkar" title="Satırı çıkar"><svg class="ic ic--sm"><use href="#i-trash"/></svg></button></td>
        </tr>`).join('');
    }
    const kalan = rows.reduce((s, r) => s + r.kalan, 0), sevk = rows.reduce((s, r) => s + r.sevk, 0);
    $('#rowCount').textContent = `${rows.length} satır`;
    $('#sumCount').textContent = `${rows.length} satır`;
    $('#sumKalan').textContent = q(kalan);
    $('#sumSevk').textContent = q(sevk);
    $('#tabCount').hidden = !rows.length;
    $('#tabCount').textContent = rows.length;
    $('#btnSeri').disabled = !rows.some((r) => r.seri);
  }
  body.addEventListener('change', (e) => {
    const inp = e.target.closest('[data-sevk]');
    if (!inp) return;
    const r = rows.find((x) => x.id === +inp.dataset.sevk);
    let v = parseNum(inp.value);
    if (v < 0) v = 0;
    if (v > r.kalan) { toast(`${r.kod}: sevk miktarı kalan miktarı (${q(r.kalan)}) aşamaz`, 'error'); v = r.kalan; }
    if (r.seri && r.seriler.length > v) { r.seriler.length = v; toast(`${r.kod}: fazla seriler çıkarıldı`); }
    r.sevk = v;
    render();
  });
  body.addEventListener('keydown', (e) => {
    const inp = e.target.closest('[data-sevk]');
    if (!inp || (e.key !== 'Enter' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    e.preventDefault();
    const all = $$('[data-sevk]', body), i = all.indexOf(inp);
    inp.dispatchEvent(new Event('change', { bubbles: true }));
    const next = $$('[data-sevk]', body)[i + (e.key === 'ArrowUp' ? -1 : 1)];
    if (next) { next.focus(); next.select(); }
  });
  body.addEventListener('focusin', (e) => { if (e.target.matches('[data-sevk]')) e.target.select(); });
  body.addEventListener('click', (e) => {
    const d = e.target.closest('[data-del]');
    if (d) { rows = rows.filter((r) => r.id !== +d.dataset.del); render(); toast('Satır listeden çıkarıldı'); return; }
    const s = e.target.closest('[data-seri]');
    if (s) openSeri(+s.dataset.seri);
  });
  function addRow(line, sevk) {
    const ex = rows.find((r) => r.id === line.id);
    if (ex) { ex.sevk = Math.min(ex.kalan, ex.sevk + sevk); return ex; }
    if (rows.length && rows[0].cari !== line.cari) return null;
    const r = { ...line, sevk: Math.min(line.kalan, sevk), seriler: [] };
    rows.push(r);
    return r;
  }

  /* ---------- Paneller ---------- */
  const backdrop = $('#msBackdrop');
  let openDrawerEl = null;
  function openDrawer(el) {
    if (openDrawerEl && openDrawerEl !== el) closeDrawer(openDrawerEl, true);
    openDrawerEl = el;
    el.hidden = false;
    backdrop.hidden = false;
    requestAnimationFrame(() => { el.classList.add('is-open'); backdrop.classList.add('is-open'); });
  }
  function closeDrawer(el, force) {
    if (!el) return;
    if (!force && el.id === 'seriDrawer' && seriDirty()) return;
    el.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    if (openDrawerEl === el) openDrawerEl = null;
    setTimeout(() => { if (!el.classList.contains('is-open')) el.hidden = true; if (!openDrawerEl) backdrop.hidden = true; }, 200);
    closeList();
  }
  $$('[data-close]').forEach((b) => b.addEventListener('click', () => closeDrawer(b.closest('.drawer'))));
  backdrop.addEventListener('click', () => closeDrawer(openDrawerEl));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && openDrawerEl && menu.hidden) closeDrawer(openDrawerEl);
  });

  /* ---------- Sipariş Detay Ara → Sevk Hareketleri ---------- */
  let pickRows = [], pickSel = new Set();
  $('#btnAra').addEventListener('click', () => {
    const isy = $('#isyeri');
    if (!isy.value.trim()) { isy.classList.add('is-invalid'); isy.focus(); return toast('İşyeri zorunlu', 'error'); }
    for (const id of ['isyeri', 'sipNo', 'cari']) if (!validateLookup(document.getElementById(id))) return;
    const as = curAs(), durum = $('#durum').value, sip = $('#sipNo').value.trim(), cari = $('#cari').value.trim();
    const bas = $('#teslimBas').value, bit = $('#teslimBit').value;
    pickRows = ORDERS.filter((o) => o.as === as
      && (durum === 'Hepsi' || (durum === 'Açık' ? o.kalan > 0 : o.kalan === 0))
      && (!sip || o.sipNo === sip) && (!cari || o.cari === cari)
      && (!bas || o.teslim >= bas) && (!bit || o.teslim <= bit));
    pickSel = new Set();
    $('#pickSearch').value = '';
    $('#pickSub').textContent = `${pickRows.length} sipariş satırı · ${as}${cari ? ` · ${CARI[cari]}` : ''}`;
    renderPick();
    openDrawer($('#pickDrawer'));
    setTimeout(() => $('#pickSearch').focus(), 220);
  });
  const movable = (o) => o.kalan > 0 && !rows.some((r) => r.id === o.id) && (!rows.length || rows[0].cari === o.cari);
  function whyNot(o) {
    if (o.kalan <= 0) return 'Kalan miktar yok';
    if (rows.some((r) => r.id === o.id)) return 'Listede';
    if (rows.length && rows[0].cari !== o.cari) return 'Farklı cari';
    return '';
  }
  function renderPick() {
    const t = norm($('#pickSearch').value.trim());
    const list = pickRows.filter((o) => !t || [o.sipNo, o.kod, o.ad, o.musSipNo].some((x) => norm(x).includes(t)));
    $('#pickBody').innerHTML = list.length ? list.map((o) => {
      const ok = movable(o), why = whyNot(o);
      return `<tr data-pick="${o.id}" class="${pickSel.has(o.id) ? 'is-selected' : ''}${ok ? '' : ' is-off'}" ${why ? `title="${why}"` : ''}>
        <td class="col-check"><input type="checkbox" ${pickSel.has(o.id) ? 'checked' : ''} ${ok ? '' : 'disabled'} aria-label="${esc(o.sipNo)} ${esc(o.kod)} seç"></td>
        <td class="num">${o.sira}</td><td>${o.tip === 'Hizmet' ? 'H' : 'S'}</td>
        <td>${esc(o.sipNo)}<small class="ms-sub">${esc(CARI[o.cari])}</small></td>
        <td>${fmtDate(o.sipTarih)}</td><td>${fmtDate(o.teslim)}</td><td>${esc(o.musSipNo) || '<span class="cari-empty">—</span>'}</td>
        <td>${esc(o.kod)}</td><td class="ms-name">${esc(o.ad)}${why ? `<small class="ms-sub ms-sub--why">${why}</small>` : ''}</td>
        <td class="num">${q(o.kalan)}</td><td class="num">${o.depoMik == null ? '<span class="cari-empty">—</span>' : q(o.depoMik)}</td>
      </tr>`;
    }).join('') : `<tr class="empty"><td colspan="11"><div class="empty-state"><span class="empty-state__icon"><svg class="ic"><use href="#i-search"/></svg></span><strong>Eşleşen sipariş satırı yok</strong><p>Filtreleri değiştirip yeniden arayın.</p></div></td></tr>`;
    const able = list.filter(movable);
    const all = $('#pickAll');
    all.checked = able.length > 0 && able.every((o) => pickSel.has(o.id));
    all.indeterminate = !all.checked && able.some((o) => pickSel.has(o.id));
    all.disabled = !able.length;
    $('#pickSel').textContent = `${pickSel.size} satır seçili`;
    $('#pickMove').disabled = $('#pickDepo').disabled = !pickSel.size;
  }
  $('#pickSearch').addEventListener('input', renderPick);
  $('#pickBody').addEventListener('click', (e) => {
    const tr = e.target.closest('[data-pick]');
    if (!tr) return;
    const o = lineOf(+tr.dataset.pick);
    if (!movable(o)) return;
    pickSel.has(o.id) ? pickSel.delete(o.id) : pickSel.add(o.id);
    // Farklı cariler aynı belgeye girmez: ilk seçilen cari belirler
    const first = lineOf([...pickSel][0]);
    if (first) [...pickSel].forEach((id) => { if (lineOf(id).cari !== first.cari) { pickSel.delete(id); toast('Aynı belgeye yalnız tek carinin satırları alınır', 'error'); } });
    renderPick();
  });
  $('#pickAll').addEventListener('change', (e) => {
    const t = norm($('#pickSearch').value.trim());
    const able = pickRows.filter((o) => movable(o) && (!t || [o.sipNo, o.kod, o.ad, o.musSipNo].some((x) => norm(x).includes(t))));
    const cari = able[0] && (rows[0]?.cari || able[0].cari);
    able.forEach((o) => { if (e.target.checked && o.cari === cari) pickSel.add(o.id); else if (!e.target.checked) pickSel.delete(o.id); });
    if (e.target.checked && able.some((o) => o.cari !== cari)) toast('Yalnız ilk carinin satırları seçildi');
    renderPick();
  });
  function moveFromPick(depoMode) {
    if ($('#detaySil').checked) rows = [];
    let n = 0, kisaltilan = 0;
    [...pickSel].forEach((id) => {
      const o = lineOf(id);
      let m = o.kalan;
      if (depoMode && o.depoMik != null && o.as === 'Satış') { m = Math.min(o.kalan, o.depoMik); if (m < o.kalan) kisaltilan++; }
      if (addRow(o, m)) n++;
    });
    render();
    closeDrawer($('#pickDrawer'), true);
    toast(`${n} satır taşındı${kisaltilan ? ` · ${kisaltilan} satırda sevk miktarı depo miktarına indirildi` : ''}`, 'success');
  }
  $('#pickMove').addEventListener('click', () => moveFromPick(false));
  $('#pickDepo').addEventListener('click', () => moveFromPick(true));

  /* ---------- Barkodla Detaylı Sevk ---------- */
  let bk = [], bkMatches = [], bkIdx = 0, bkGiris = 0;
  const bkSel = new Set();
  $('#btnBarkod').addEventListener('click', () => {
    openDrawer($('#barkodDrawer'));
    renderBk();
    setTimeout(() => $('#bkBarkod').focus(), 220);
  });
  function bkCapacity(o) {
    const inList = rows.find((r) => r.id === o.id)?.sevk || 0;
    const inBk = bk.filter((x) => x.line.id === o.id).reduce((s, x) => s + x.miktar, 0);
    return o.kalan - inList - inBk;
  }
  function showMatch() {
    const o = bkMatches[bkIdx];
    $('#bkSip').value = o ? o.sipNo : '';
    $('#bkStok').value = o ? o.kod : '';
    $('#bkStokAd').value = o ? o.ad : '';
    $('#bkDepo').value = o ? o.depo : '';
    $('#bkDepoAd').value = o ? DEPO[o.depo] || '' : '';
    $('#bkMatch').hidden = bkMatches.length < 2;
    $('#bkMatchTxt').innerHTML = o ? `Barkod <b>${bkMatches.length}</b> sipariş satırında var · <b>${bkIdx + 1} / ${bkMatches.length}</b> · ${esc(CARI[o.cari])}, kalan ${q(bkCapacity(o))}` : '';
    $('#bkAddRow').hidden = $('#bkOto').checked || !o;
  }
  function bkAdd(o) {
    const m = parseNum($('#bkMiktar').value) || 1;
    if (rows.length && rows[0].cari !== o.cari) return toast('Listede başka carinin satırları var', 'error');
    const firstBk = bk[0]?.line.cari;
    if (firstBk && firstBk !== o.cari) return toast('Okutulan liste başka cariye ait', 'error');
    if (m > bkCapacity(o)) return toast(`${o.kod}: kalan miktar ${q(bkCapacity(o))}, daha fazla eklenemez`, 'error');
    const ex = bk.find((x) => x.line.id === o.id && x.parti === $('#bkParti').value);
    if (ex) ex.miktar += m;
    else bk.push({ gs: ++bkGiris, line: o, miktar: m, parti: $('#bkParti').value, oz: [$('#bkOz1').value, $('#bkOz2').value, $('#bkOz3').value] });
    renderBk();
    toast(`${o.kod} · ${q(m)} ${o.birim} eklendi`, 'success');
  }
  $('#bkBarkod').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const code = e.target.value.trim();
    if (!code) return;
    const cari = rows[0]?.cari || $('#cari').value.trim();
    bkMatches = ORDERS.filter((o) => o.barkod === code && o.as === curAs() && o.kalan > 0 && (!cari || o.cari === cari));
    bkIdx = Math.max(0, bkMatches.findIndex((o) => bkCapacity(o) > 0));
    if (!bkMatches.length) { showMatch(); e.target.select(); return toast('Bu barkoda ait açık sipariş satırı yok', 'error'); }
    showMatch();
    if ($('#bkOto').checked) { bkAdd(bkMatches[bkIdx]); e.target.value = ''; }
  });
  $('#bkOto').addEventListener('change', showMatch);
  $('#bkPrev').addEventListener('click', () => { bkIdx = (bkIdx - 1 + bkMatches.length) % bkMatches.length; showMatch(); });
  $('#bkNext').addEventListener('click', () => { bkIdx = (bkIdx + 1) % bkMatches.length; showMatch(); });
  $('#bkAdd').addEventListener('click', () => { if (bkMatches[bkIdx]) { bkAdd(bkMatches[bkIdx]); $('#bkBarkod').value = ''; $('#bkBarkod').focus(); } });
  function renderBk() {
    $('#bkBody').innerHTML = bk.length ? bk.map((x) => `
      <tr data-bk="${x.gs}" class="${bkSel.has(x.gs) ? 'is-selected' : ''}">
        <td class="col-check"><input type="checkbox" ${bkSel.has(x.gs) ? 'checked' : ''} aria-label="${x.gs}. girişi seç"></td>
        <td class="num">${x.gs}</td><td>${x.line.tip === 'Hizmet' ? 'H' : 'S'}</td><td>${esc(x.line.sipNo)}</td>
        <td>${fmtDate(x.line.sipTarih)}</td><td>${fmtDate(TODAY)}</td><td>${esc(x.line.kod)}</td>
        <td class="ms-name">${esc(x.line.ad)}${x.parti ? `<small class="ms-sub">Parti ${esc(x.parti)}</small>` : ''}</td>
        <td class="num">${q(x.miktar)}</td>
      </tr>`).join('') : `<tr class="empty"><td colspan="9"><div class="empty-state"><span class="empty-state__icon"><svg class="ic"><use href="#i-barcode"/></svg></span><strong>Henüz okutma yok</strong></div></td></tr>`;
    const all = $('#bkAll');
    all.checked = bk.length > 0 && bk.every((x) => bkSel.has(x.gs));
    all.indeterminate = !all.checked && bkSel.size > 0;
    $('#bkMove').disabled = !bk.length;
    $('#bkDel').disabled = !bkSel.size;
    $('#bkMove').lastChild.textContent = bkSel.size ? 'Seçilenleri Taşı' : 'Tümünü Taşı';
  }
  $('#bkBody').addEventListener('click', (e) => {
    const tr = e.target.closest('[data-bk]');
    if (!tr) return;
    const gs = +tr.dataset.bk;
    bkSel.has(gs) ? bkSel.delete(gs) : bkSel.add(gs);
    renderBk();
  });
  $('#bkAll').addEventListener('change', (e) => { bk.forEach((x) => (e.target.checked ? bkSel.add(x.gs) : bkSel.delete(x.gs))); renderBk(); });
  $('#bkDel').addEventListener('click', () => { bk = bk.filter((x) => !bkSel.has(x.gs)); bkSel.clear(); renderBk(); });
  $('#bkMove').addEventListener('click', () => {
    const list = bkSel.size ? bk.filter((x) => bkSel.has(x.gs)) : bk;
    if ($('#detaySil').checked && list.length) rows = [];
    list.forEach((x) => addRow(x.line, x.miktar));
    const n = list.length;
    bk = bk.filter((x) => !list.includes(x));
    bkSel.clear();
    render(); renderBk();
    toast(`${n} okutma listeye taşındı`, 'success');
    if (!bk.length) closeDrawer($('#barkodDrawer'), true);
  });

  /* ---------- Seri Bilgileri ---------- */
  let sr = null; // { draft: Map(id → seriler), cur: id, dirty, warned }
  const seriRows = () => rows.filter((r) => r.seri);
  const genSerial = (kod, n) => `SN-${kod.replace('-', '')}-${String(n).padStart(5, '0')}`;
  function seriDirty() {
    if (!sr || !sr.dirty) return false;
    if (sr.warned) { sr = null; return false; }
    sr.warned = true;
    toast('Kaydedilmemiş seriler var. Kaydet’e basın ya da vazgeçmek için tekrar kapatın.', 'error');
    setTimeout(() => { if (sr) sr.warned = false; }, 4000);
    return true;
  }
  $('#btnSeri').addEventListener('click', () => {
    const list = seriRows();
    if (!list.length) return toast('Listede seri takipli satır yok');
    openSeri((list.find((r) => r.seriler.length < r.sevk) || list[0]).id);
  });
  function openSeri(id) {
    sr = { draft: new Map(seriRows().map((r) => [r.id, r.seriler.map((s) => ({ ...s }))])), cur: id, dirty: false, warned: false, sel: new Set() };
    renderSeri();
    openDrawer($('#seriDrawer'));
    setTimeout(() => $('#srNo').focus(), 220);
  }
  function curRow() { return rows.find((r) => r.id === sr.cur); }
  function renderSeri() {
    $('#srRows').innerHTML = seriRows().map((r, i) => {
      const n = sr.draft.get(r.id).length;
      const st = r.sevk && n === r.sevk ? 'ok' : n ? 'part' : 'none';
      return `<tr data-sr="${r.id}" class="${r.id === sr.cur ? 'is-selected' : ''}"><td class="num">${(rows.indexOf(r) + 1) * 10}</td><td>${esc(r.depo)}</td><td>${esc(r.kod)}</td><td class="ms-name">${esc(r.ad)}</td><td class="num">${q(r.sevk)}</td><td><span class="ms-seri-pill ms-seri-pill--${st}">${n} / ${r.sevk}</span></td></tr>`;
    }).join('');
    const r = curRow(), list = sr.draft.get(r.id);
    $('#srStok').value = r.kod;
    $('#srStokAd').value = r.ad;
    $('#srCount').textContent = `${list.length} / ${r.sevk}`;
    $('#srBar').style.width = `${r.sevk ? Math.min(100, (list.length / r.sevk) * 100) : 0}%`;
    $('#srBar').classList.toggle('is-done', r.sevk > 0 && list.length === r.sevk);
    $('#srList').innerHTML = list.length ? list.map((s, i) => `
      <li class="${sr.sel.has(i) ? 'is-selected' : ''}"><label><input type="checkbox" data-sri="${i}" ${sr.sel.has(i) ? 'checked' : ''}><span><b>${esc(s.no)}</b>${[s.no2, s.no3, s.no4].filter(Boolean).map((x) => `<small>${esc(x)}</small>`).join('')}</span></label>
      <button type="button" class="btn btn--icon btn--sm" data-srdel="${i}" aria-label="${esc(s.no)} serisini sil"><svg class="ic ic--sm"><use href="#i-x"/></svg></button></li>`).join('')
      : '<li class="ms-seri__empty">Henüz seri okutulmadı</li>';
    const all = $('#srAll');
    all.checked = list.length > 0 && sr.sel.size === list.length;
    all.indeterminate = sr.sel.size > 0 && !all.checked;
    $('#srDelSel').disabled = !sr.sel.size;
    $('#srDelAll').disabled = !list.length;
    $('#srToplu').disabled = list.length >= r.sevk;
  }
  function usedSerials(kod) {
    const s = new Set();
    rows.filter((r) => r.kod === kod).forEach((r) => (sr.draft.get(r.id) || []).forEach((x) => s.add(x.no)));
    return s;
  }
  function addSerial(no, extra = {}) {
    const r = curRow(), list = sr.draft.get(r.id);
    if ($('#srSil').checked) {
      const i = list.findIndex((s) => s.no === no);
      if (i < 0) return toast(`${no} listede yok`, 'error'), false;
      list.splice(i, 1); sr.dirty = true; sr.sel.clear(); renderSeri(); toast(`${no} çıkarıldı`); return true;
    }
    if (usedSerials(r.kod).has(no)) return toast(`${no} zaten okutuldu`, 'error'), false;
    if (list.length >= r.sevk) return toast(`Sevk miktarı kadar seri okutuldu (${r.sevk})`, 'error'), false;
    list.push({ no, no2: extra.no2 || '', no3: extra.no3 || '', no4: extra.no4 || '' });
    sr.dirty = true;
    if ($('#srKontrol').checked && list.length === r.sevk) {
      toast(`${r.kod}: okutma tamamlandı (${r.sevk} / ${r.sevk})`, 'success');
      const next = seriRows().find((x) => sr.draft.get(x.id).length < x.sevk);
      if (next) sr.cur = next.id;
    }
    renderSeri();
    return true;
  }
  $('#srNo').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const no = e.target.value.trim();
    if (!no) return;
    if (addSerial(no, { no2: $('#srNo2').value.trim(), no3: $('#srNo3').value.trim(), no4: $('#srNo4').value.trim() })) {
      ['#srNo', '#srNo2', '#srNo3', '#srNo4'].forEach((s) => ($(s).value = ''));
    } else e.target.select();
    $('#srNo').focus();
  });
  ['#srNo2', '#srNo3', '#srNo4'].forEach((s) => $(s).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#srNo').focus(); } }));
  function availableSerials(kod, n) {
    const used = usedSerials(kod), out = [];
    for (let i = 1; out.length < n && i < 5000; i++) { const s = genSerial(kod, i); if (!used.has(s)) out.push(s); }
    return out;
  }
  $('#srNoBtn').addEventListener('click', () => {
    const r = curRow();
    const items = availableSerials(r.kod, 20).map((s) => ({ v: s, n: DEPO[r.depo] || '' }));
    openList($('#srNo'), items, (o) => { addSerial(o.v); $('#srNo').focus(); });
  });
  $('#srRows').addEventListener('click', (e) => {
    const tr = e.target.closest('[data-sr]');
    if (!tr) return;
    sr.cur = +tr.dataset.sr; sr.sel.clear(); renderSeri(); $('#srNo').focus();
  });
  $('#srList').addEventListener('change', (e) => {
    const c = e.target.closest('[data-sri]');
    if (!c) return;
    c.checked ? sr.sel.add(+c.dataset.sri) : sr.sel.delete(+c.dataset.sri);
    renderSeri();
  });
  $('#srList').addEventListener('click', (e) => {
    const d = e.target.closest('[data-srdel]');
    if (!d) return;
    sr.draft.get(sr.cur).splice(+d.dataset.srdel, 1); sr.dirty = true; sr.sel.clear(); renderSeri();
  });
  $('#srAll').addEventListener('change', (e) => {
    const list = sr.draft.get(sr.cur);
    sr.sel = e.target.checked ? new Set(list.map((_, i) => i)) : new Set();
    renderSeri();
  });
  $('#srDelSel').addEventListener('click', () => {
    const n = sr.sel.size;
    sr.draft.set(sr.cur, sr.draft.get(sr.cur).filter((_, i) => !sr.sel.has(i)));
    sr.sel.clear(); sr.dirty = true; renderSeri(); toast(`${n} seri silindi`);
  });
  $('#srDelAll').addEventListener('click', () => {
    const n = sr.draft.get(sr.cur).length;
    sr.draft.set(sr.cur, []); sr.sel.clear(); sr.dirty = true; renderSeri(); toast(`${curRow().kod}: ${n} seri silindi`);
  });
  $('#srToplu').addEventListener('click', () => {
    const r = curRow(), list = sr.draft.get(r.id);
    const add = availableSerials(r.kod, r.sevk - list.length);
    add.forEach((no) => list.push({ no, no2: '', no3: '', no4: '' }));
    sr.dirty = true; renderSeri();
    toast(`${add.length} seri depodan sırayla alındı`, 'success');
  });
  $('#srCsv').addEventListener('click', () => $('#srCsvFile').click());
  $('#srCsvFile').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const text = await f.text();
    e.target.value = '';
    const r = curRow(), list = sr.draft.get(r.id), used = usedSerials(r.kod);
    let added = 0, skipped = 0;
    text.split(/\r?\n/).map((l) => l.split(/[;,\t]/).map((x) => x.trim())).filter((c) => c[0]).forEach((c, i) => {
      if (i === 0 && /seri/i.test(c[0])) return;
      if (list.length >= r.sevk || used.has(c[0])) { skipped++; return; }
      list.push({ no: c[0], no2: c[1] || '', no3: c[2] || '', no4: c[3] || '' }); used.add(c[0]); added++;
    });
    sr.dirty = true; renderSeri();
    toast(`${added} seri eklendi${skipped ? ` · ${skipped} satır atlandı (tekrar ya da fazla)` : ''}`, added ? 'success' : 'error');
  });
  $('#srSave').addEventListener('click', () => {
    sr.draft.forEach((list, id) => { const r = rows.find((x) => x.id === id); if (r) r.seriler = list; });
    sr.dirty = false;
    const eksik = seriRows().filter((r) => r.seriler.length < r.sevk).length;
    closeDrawer($('#seriDrawer'), true);
    sr = null;
    render();
    toast(eksik ? `Seriler kaydedildi · ${eksik} satırda eksik seri var` : 'Seriler kaydedildi', eksik ? undefined : 'success');
  });

  /* ---------- 2 · Belge oluşturma ---------- */
  function renderStrip() {
    const list = rows.filter((r) => r.sevk > 0);
    const strip = $('#msStrip');
    if (!list.length) {
      strip.className = 'ms-strip ms-strip--warn';
      strip.innerHTML = `<svg class="ic ic--sm"><use href="#i-alert"/></svg><span>Belge oluşturmak için önce sevk edilecek satırları getirin.</span><button class="btn btn--sm" type="button" data-goto="detay">Satırlara git</button>`;
      return;
    }
    const sevk = list.reduce((s, r) => s + r.sevk, 0);
    const eksik = list.filter((r) => r.seri && r.seriler.length < r.sevk);
    strip.className = 'ms-strip' + (eksik.length ? ' ms-strip--warn' : '');
    strip.innerHTML = `<svg class="ic ic--sm"><use href="#i-${eksik.length ? 'alert' : 'check'}"/></svg>
      <span><b>${list.length} satır</b> · sevk miktarı <b>${q(sevk)}</b> · ${esc(CARI[list[0].cari])} (${esc(list[0].cari)})${eksik.length ? ` · <b>${eksik.length} satırda seri eksik</b>` : ''}</span>
      ${eksik.length ? '<button class="btn btn--sm" type="button" data-goto="seri">Seri bilgilerini aç</button>' : '<button class="btn btn--sm" type="button" data-goto="detay">Satırları gör</button>'}`;
  }
  $('#msStrip').addEventListener('click', (e) => {
    const g = e.target.closest('[data-goto]');
    if (!g) return;
    if (g.dataset.goto === 'seri') { const r = rows.find((x) => x.seri && x.seriler.length < x.sevk); if (r) openSeri(r.id); }
    else showTab('detay');
  });
  const REQ = { irsaliye: ['irsTarih', 'irsTur'], fatura: ['fatTarih', 'fatTur', 'kapaliTip'], stok: ['stkTarih', 'hrkTur', 'karsiDepo'] };
  const PREFIX = { irsaliye: ['irsNo', 'irsSeri', 'irsSira', 'IRS', 'İrsaliye', 'irsYazdir'], fatura: ['fatNo', 'fatSeri', 'fatSira', 'FAT', 'Fatura', 'fatYazdir'], stok: ['stkBelge', 'stkSeri', 'stkSira', 'STK', 'Stok hareketi', 'stkYazdir'] };
  let counter = 124;
  /* Oluşturulan belge ilgili listeye yazılır, siparişin kalan miktarı düşer.
     Önce irsaliye, sonra fatura oluşturulursa fatura irsaliyeye bağlanır. */
  const I = window.IRSALIYE, FT = window.FATURA, S = window.STOK; let islendi = false, irsRec = null;
  function siradakiNo(key) { const y = TODAY.slice(0, 4), alis = curAs() === 'Alış'; if (key === 'fatura') return FT.nextNo(FT.load(), alis ? 'Alış' : 'Satış', y); if (key === 'stok') return S.yeniFis('hareket', {}).no; return `ZDI${y}${String(I.load().filter((r) => r.no.startsWith('ZDI' + y)).reduce((m, r) => Math.max(m, +r.no.slice(7) || 0), 0) + 1).padStart(9, '0')}`; }
  function belgeKaydet(key, no, list) {
    const alis = curAs() === 'Alış', o = list[0], tarih = $({ irsaliye: '#irsTarih', fatura: '#fatTarih', stok: '#stkTarih' }[key]).value, G = {}; list.forEach((r) => { (G[r.sipNo] = G[r.sipNo] || []).push({ code: r.kod, qty: r.sevk, carpan: r.carpan }); });
    if (new Set(list.map((r) => r.para)).size > 1) return 'Farklı para birimindeki siparişler aynı belgede olamaz';
    const L = list.map((r) => ({ code: r.kod, name: r.ad, unit: r.birim, ...(r.carpan ? { carpan: r.carpan } : {}), depot: r.depo, qty: r.sevk, price: Math.round(r.price * 10000) / 10000, ...(r.tip === 'Hizmet' ? { muh: true } : {}) })), sip = Object.keys(G).join(', ');
    if (key === 'stok') { const st = list.filter((r) => r.tip === 'Stok'); if (!st.length) return 'Stok hareketi için stok satırı gerekli'; if (irsRec || islendi) return 'Bu sevkin belgesi oluştu; stok zaten hareket gördü'; S.fisYaz({ ...S.yeniFis('hareket', { hareket: alis ? 'STG-101' : 'STC-101', tarih, depo: st[0].depo, depo2: '', acik: `Sipariş ${sip}`, lines: st.map((r) => ({ code: r.kod, qty: r.sevk, price: S.maliyet(r.kod) })) }), no }); }
    if (key === 'irsaliye') { const l = I.load(); if (l.some((r) => r.no === no)) return `${no} numaralı irsaliye zaten var`; if (islendi) return 'Bu sevkin faturası oluştu; ayrıca irsaliye oluşturulamaz'; irsRec = { id: l.reduce((m, r) => Math.max(m, r.id), 0) + 1, isyeri: 'ZDTEST', hareket: alis ? 'IRS-201' : 'IRS-101', cari: o.cari, para: o.para, kur: o.kur, durum: 'İrsaliye', saat: window.ORTAK.nowTime(), tarih, no, km: 'KM01', siparis: sip, lines: L }; l.push(irsRec); I.save(l); }
    if (key === 'fatura') { const l = FT.load(); if (l.some((r) => r.no === no)) return `${no} numaralı fatura zaten var`; FT.add({ hareket: alis ? 'FTA-201' : 'FTS-101', tip: alis ? 'Alış' : 'Satış', cari: o.cari, para: o.para, kur: o.kur, tarih, no, kaynak: irsRec ? 'İrsaliye' : 'Sipariş', irs: irsRec ? irsRec.no : '', vade: tarih, vadeGun: 0, lines: L }); if (irsRec) { const x = I.load(); x.find((r) => r.id === irsRec.id).durum = 'Faturalandı'; I.save(x); } }
    if (!islendi) { Object.entries(G).forEach(([n, x]) => SIP[curAs()].sevkIsle(SIP[curAs()], n, x)); islendi = true; }
    return '';
  }
  $$('[data-create]').forEach((btn) => btn.addEventListener('click', () => {
    const key = btn.dataset.create, card = btn.closest('.ms-doc');
    const list = rows.filter((r) => r.sevk > 0);
    if (!list.length) { showTab('detay'); return toast('Sevk edilecek satır yok', 'error'); }
    const eksik = list.filter((r) => r.seri && r.seriler.length < r.sevk);
    if (eksik.length && key !== 'fatura') return toast(`Seri bilgisi eksik: ${eksik.map((r) => `${r.kod} (${r.seriler.length}/${r.sevk})`).join(', ')}`, 'error');
    const missing = REQ[key].filter((id) => !document.getElementById(id).value.trim());
    $$('.input, select', card).forEach((el) => el.classList.toggle('is-invalid', missing.includes(el.id)));
    if (missing.length) { document.getElementById(missing[0]).focus(); return toast(`${missing.map((id) => $(`label[for="${id}"]`).textContent).join(', ')} zorunlu`, 'error'); }
    for (const inp of $$('[data-lk]', card)) if (!validateLookup(inp)) return;
    const [noId, seriId, siraId, pre, label, printId] = PREFIX[key];
    const seri = $('#' + seriId).value.trim().toUpperCase() || pre;
    const no = $('#' + noId).value.trim() || ($('#' + seriId).value.trim() || $('#' + siraId).value.trim() ? `${seri}${TODAY.slice(0, 4)}${String($('#' + siraId).value.trim() || ++counter).padStart(9, '0')}` : '') || siradakiNo(key);
    const sonuc = belgeKaydet(key, no, list); if (sonuc) return toast(sonuc, 'error');
    done[key] = no;
    const state = $('[data-doc-state]', card);
    state.hidden = false;
    state.innerHTML = `<svg class="ic ic--xs"><use href="#i-check"/></svg>Oluşturuldu · ${esc(no)}`;
    card.classList.add('is-done');
    btn.disabled = true;
    btn.lastChild.textContent = 'Oluşturuldu';
    toast(`${label} oluşturuldu: ${no}${$('#' + printId).checked ? ' · yazdırılıyor' : ''}`, 'success');
  }));

  /* ---------- Ortak: menüler, üst bar yüksekliği ---------- */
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
  const topbar = $('.topbar'), tabsEl = $('.tabs');
  const ro = new ResizeObserver(() => {
    document.documentElement.style.setProperty('--topbar-h', `${topbar.offsetHeight}px`);
    document.documentElement.style.setProperty('--tabs-h', `${tabsEl.offsetHeight}px`);
  });
  ro.observe(topbar); ro.observe(tabsEl);

  /* ---------- Başlangıç ---------- */
  setVal('isyeri', 'ZDTEST'); setVal('isyeriAdi', 'ZD TEST FİRMASI');
  syncAlis();
  render();
})();
