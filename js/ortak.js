/* =========================================================
   girus · Ortak yardımcılar
   Hızlı Müstahsil Girişi, Hızlı Satış Oluştur ve Dağıtım Anahtarı kullanır:
   biçimler, bildirim, sarı alan (liste) davranışı, açılır menü ve sayfa kabuğu.
   ========================================================= */
(() => {
  // Sayfa ikon setinde olmayan ikonlar
  document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="i-duzelt" viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></symbol><symbol id="i-kolon-ara" viewBox="0 0 24 24"><path d="M3 5h18M3 10h7M3 15h5"/><circle cx="15" cy="15" r="4"/><path d="M18 18l3 3"/></symbol></svg>');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = (s) => String(s ?? '').toLocaleLowerCase('tr-TR');
  const fmt2 = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmt4 = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  const SYM = { TRY: '₺', USD: '$', EUR: '€' };
  const money = (n, cur = 'TRY') => `${fmt2.format(n || 0)}\u00a0${SYM[cur] || cur}`;
  const fmtDate = (iso) => (iso ? iso.split('-').reverse().join('.') : '');
  const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
  // "1.250,50", "1250,5" ve binlik noktalı "1.250" Türkçe yazımla okunur; boş alan 0, geçersiz metin NaN
  const parseNum = (v) => {
    let s = String(v ?? '').trim().replace(/\s/g, '');
    if (!s) return 0;
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    const n = Number(s);
    return Number.isFinite(n) ? n : NaN;
  };
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = () => iso(new Date());
  const nowTime = () => new Date().toTimeString().slice(0, 5);
  const read = (key, def) => { try { const s = JSON.parse(localStorage.getItem(key) || 'null'); if (s !== null) return s; } catch (e) { /* yoksay */ } return def; };
  const write = (key, val) => { try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; } };

  function toast(msg, kind) {
    const el = $('#toast');
    el.textContent = msg;
    el.className = 'toast is-visible' + (kind ? ' is-' + kind : '');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => el.classList.remove('is-visible'), 3400);
  }

  const ic = (n, cls = 'ic--sm') => `<svg class="ic ${cls}"><use href="#i-${n}"/></svg>`;
  // Tablo hücresi için sarı alan
  const lkCell = (key, i, val, label, { req, off } = {}) => `<div class="input-group lk"><input class="input${req ? ' req' : ''}" data-lk="${key}" data-i="${i}" value="${esc(val)}" autocomplete="off" aria-label="${label}"${off ? ' readonly' : ''}><button type="button" class="input-group__btn" data-lk-btn aria-label="${label} listesini aç"${off ? ' disabled' : ''}>${ic('more')}</button></div>`;

  /* Sarı alanlar: optionsOf(input) seçenekleri verir, onPick(input, seçenek|null) seçimi işler */
  function lookup({ optionsOf, onPick }) {
    const menu = $('#lkMenu');
    let cur = null, items = [], active = 0;
    const close = () => { menu.hidden = true; menu.style.display = ''; cur = null; };
    function open(inp) {
      const q = inp.dataset.typed === '1' ? norm(inp.value.trim()) : '';
      items = optionsOf(inp).filter((o) => !q || norm(o.v).includes(q) || norm(o.n).includes(q));
      if (!items.length) { close(); if (!q) toast('Listede kayıt yok'); return; }
      cur = inp; active = 0;
      menu.innerHTML = items.map((o, i) => `<button type="button" role="option" data-i="${i}" class="${i ? '' : 'is-active'}"><b>${esc(o.v)}</b><span>${esc(o.n)}</span></button>`).join('');
      menu.hidden = false;
      const r = inp.closest('.input-group').getBoundingClientRect();
      Object.assign(menu.style, { left: '0px', top: '0px', minWidth: `${Math.max(r.width, 300)}px`, display: 'block' });
      const h = menu.offsetHeight, w = menu.offsetWidth;
      const up = r.bottom + 4 + h > innerHeight && r.top - 4 - h > 0;
      Object.assign(menu.style, { left: `${Math.max(8, Math.min(r.left, innerWidth - w - 8))}px`, top: `${up ? r.top - 4 - h : r.bottom + 4}px` });
    }
    const mark = () => $$('button', menu).forEach((b, i) => { b.classList.toggle('is-active', i === active); if (i === active) b.scrollIntoView({ block: 'nearest' }); });
    function set(inp, o) {
      inp.value = o ? o.v : ''; inp.dataset.typed = ''; inp.classList.remove('is-invalid');
      const nm = inp.id && $(`[data-lk-name="${inp.id}"]`);
      if (nm) nm.value = o ? o.n : '';
      onPick(inp, o);
    }
    const pick = (i) => { const inp = cur, o = items[i]; close(); inp.focus(); set(inp, o); };
    const setById = (id, v) => { const inp = $('#' + id); set(inp, optionsOf(inp).find((x) => x.v === v) || (v ? { v, n: '' } : null)); };
    menu.addEventListener('mousedown', (e) => e.preventDefault());
    menu.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) pick(+b.dataset.i); });
    document.addEventListener('scroll', (e) => { if (!menu.hidden && !menu.contains(e.target)) close(); }, true);
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-lk-btn]');
      if (b) { const inp = b.closest('.input-group').querySelector('input'); if (inp.readOnly) return; inp.dataset.typed = ''; inp.focus({ preventScroll: true }); open(inp); return; }
      if (!e.target.closest('#lkMenu')) close();
    });
    document.addEventListener('input', (e) => {
      const inp = e.target.closest('[data-lk]');
      if (!inp) return;
      inp.dataset.typed = '1'; inp.classList.remove('is-invalid');
      const nm = inp.id && $(`[data-lk-name="${inp.id}"]`);
      if (nm) nm.value = '';
      if (inp.value.trim()) open(inp); else close();
    });
    document.addEventListener('keydown', (e) => {
      const inp = e.target.closest && e.target.closest('[data-lk]');
      if (!inp || inp.readOnly) return;
      const isOpen = !menu.hidden && cur === inp;
      if (e.key === 'ArrowDown') { e.preventDefault(); if (!isOpen) open(inp); else { active = (active + 1) % items.length; mark(); } }
      else if (e.key === 'ArrowUp' && isOpen) { e.preventDefault(); active = (active - 1 + items.length) % items.length; mark(); }
      else if (e.key === 'Enter' && isOpen) { e.preventDefault(); pick(active); }
      else if (e.key === 'Escape' && isOpen) close();
    });
    document.addEventListener('focusout', (e) => {
      const inp = e.target.closest && e.target.closest('[data-lk]');
      if (inp && cur === inp) close(); // alandan çıkınca liste açık kalmaz
      if (!inp || inp.dataset.typed !== '1') return;
      const v = inp.value.trim();
      if (!v) return set(inp, null);
      const o = optionsOf(inp).find((x) => norm(x.v) === norm(v));
      if (o) return set(inp, o);
      inp.classList.add('is-invalid');
      toast(`"${v}" listede yok`, 'error');
    });
    return { set, setById, close };
  }

  /* Üst bar açılır menüleri ve sol menü düğmesi */
  function shell() {
    const closeMenus = () => $$('.dropdown.is-open').forEach((d) => d.classList.remove('is-open'));
    $$('main [data-soon]').forEach((b) => b.addEventListener('click', () => { toast(`${b.dataset.soon} · bu ekran prototipte henüz yok`); closeMenus(); }));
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
    const sync = () => { document.documentElement.style.setProperty('--topbar-h', topbar.offsetHeight + 'px'); document.documentElement.style.setProperty('--tabs-h', '0px'); };
    sync();
    if (window.ResizeObserver) new ResizeObserver(sync).observe(topbar);
    return { closeMenus };
  }

  /* ---------- Excel (.xlsx) ve dosya indirme ---------- */
  const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc32 = (b) => { let c = 0xFFFFFFFF; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  // Sıkıştırmasız zip: küçük şablon için yeterli
  function zip(files) {
    const enc = new TextEncoder(), parts = [], dir = []; let off = 0;
    const head = (sig, len, f, o) => { const v = new DataView(new ArrayBuffer(len)); v.setUint32(0, sig, true); f(v, o); return new Uint8Array(v.buffer); };
    files.forEach(([name, text]) => {
      const n = enc.encode(name), b = enc.encode(text), crc = crc32(b);
      const ortak = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x0800, true); v.setUint16(o + 8, 0x21, true); v.setUint32(o + 10, crc, true); v.setUint32(o + 14, b.length, true); v.setUint32(o + 18, b.length, true); v.setUint16(o + 22, n.length, true); };
      parts.push(head(0x04034b50, 30, (v) => ortak(v, 4)), n, b);
      const at = off; dir.push(head(0x02014b50, 46, (v) => { v.setUint16(4, 20, true); ortak(v, 6); v.setUint32(42, at, true); }), n);
      off += 30 + n.length + b.length;
    });
    const size = dir.reduce((s, x) => s + x.length, 0);
    return new Blob([...parts, ...dir, head(0x06054b50, 22, (v) => { v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, size, true); v.setUint32(16, off, true); })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  // satirlar: ilk satır başlık; sayılar sayı, metinler metin biçiminde yazılır
  function xlsx(sayfa, satirlar, genislik = []) {
    const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', OD = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PR = 'http://schemas.openxmlformats.org/package/2006/relationships';
    const harf = (i) => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + (i % 26));
    const c = (v, i, r) => (v === '' || v === null || v === undefined ? '' : typeof v === 'number' ? `<c r="${harf(i)}${r}" s="3"><v>${v}</v></c>` : `<c r="${harf(i)}${r}" t="inlineStr" s="${r === 1 ? 2 : 1}"><is><t xml:space="preserve">${esc(String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''))}</t></is></c>`);
    const n = satirlar[0].length, G = Array.from({ length: n }, (_, i) => genislik[i] || 18);
    const sheet = `${X}<worksheet xmlns="${NS}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${G.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}"${i === 0 ? ' style="1"' : ''} customWidth="1"/>`).join('')}</cols><sheetData>${satirlar.map((s, r) => `<row r="${r + 1}">${s.map((v, i) => c(v, i, r + 1)).join('')}</row>`).join('')}</sheetData></worksheet>`;
    return zip([
      ['[Content_Types].xml', `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
      ['_rels/.rels', `${X}<Relationships xmlns="${PR}"><Relationship Id="rId1" Type="${OD}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `${X}<workbook xmlns="${NS}" xmlns:r="${OD}"><sheets><sheet name="${esc(sayfa.replace(/[\\/?*:[\]]/g, ' ').slice(0, 31))}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', `${X}<Relationships xmlns="${PR}"><Relationship Id="rId1" Type="${OD}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${OD}/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', `${X}<styleSheet xmlns="${NS}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf/><xf numFmtId="49" applyNumberFormat="1"/><xf fontId="1" applyFont="1"/><xf numFmtId="4" applyNumberFormat="1"/></cellXfs></styleSheet>`],
      ['xl/worksheets/sheet1.xml', sheet],
    ]);
  }
  function indir(ad, icerik, tip) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(icerik instanceof Blob ? icerik : new Blob([icerik], { type: tip }));
    a.download = ad; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  window.ORTAK = { $, $$, esc, norm, fmt2, fmt4, money, fmtDate, round2, parseNum, iso, today, nowTime, read, write, toast, ic, lkCell, lookup, shell, xlsx, indir };
})();
