/* =========================================================
   girus · Ekran motoru
   Liste ekranları tek tanımdan kurulur. Yerleşim ilkeleri:
   · Sekmeler listenin üstündedir ve o listenin alt kümelerini gösterir (sayılarıyla).
   · Arama, tarih ve öne çıkan filtreler listenin araç çubuğundadır; değişince anında uygulanır.
     Seyrek kullanılanlar "Filtreler" panelinde, etkin olanlar etiket olarak görünür.
   · Toplu işlemler satır seçilince listenin altında çıkan çubuktadır.
   · Tek satır işlemleri satırın sonunda ve satıra tıklayınca açılan panelin altındadır.
   · İşlemin gerektirdiği bilgi (red nedeni, not…) işlem anında sorulur.

   EKRAN.tanim(anahtar, () => ({
     baslik, ikon, aciklama, uyari, ustHtml, altHtml, ozet: (rows, f) => [[ad, değer]]
     dugme:  [{ id, ad, ikon, cls, secim | tek, uygun: (r) => bool }]
     sekme:  [{ id, ad }]
     alan:   [{ k, ad, t, ops, def, on }]     on: araç çubuğunda göster (tarih2 hep oradadır)
             t: lk | lk2 | tarih | tarih2 | metin | metin2 | sec | sw | coklu
     veri:   (f, sekmeId, ctx) => satırlar
     kolon:  [{ k, ad, w, t, get, html, sec, top, gizli }]
     grup:   (r) => ({ k, html })              aynı k'li ardışık satırların üstüne başlık satırı koyar
     sinif:  (r) => 'satır sınıfı' · gizle: (r) => arama yokken gizli mi (ağaç) · sade: arama ve kolon araçları olmadan
     secim:  true → onay kutuları;  secilemez: (r) => neden | ''
     detay:  { baslik, kolon, veri }          satır panelinde gösterilir
     ac:     (r, ctx) => {}                   satıra tıklama (yoksa bilgi paneli)
     islem:  { id: (ctx) => {} }
   }))
   ========================================================= */
(() => {
  const O = window.ORTAK;
  if (window.TANIM && window.TANIM.raporSuz) window.TANIM.raporSuz();
  const { $, $$, esc, norm, fmt2, fmtDate, round2, toast, ic, lookup, shell, read, write } = O;
  const TANIM = {};
  const RENK = { Hazır: 'gray', 'Bekliyor': 'amber', 'Onay Bekliyor': 'amber', Gönderildi: 'blue', Onaylandı: 'green', Kabul: 'green', Hatalı: 'red', Red: 'red', İptal: 'gray', Alındı: 'blue', Yeni: 'amber', İşlendi: 'green', İşlenmedi: 'amber', Kayıtlı: 'green', Kayıtsız: 'amber', 'Kısmi Kabul': 'amber', Faturalandı: 'green', İrsaliye: 'blue', Taslak: 'gray', Eşleşti: 'green', Eşleşmedi: 'amber', Aktif: 'green', Pasif: 'gray' };
  const rozet = (d) => (d ? `<span class="rep-badge rep-badge--${RENK[d] || 'blue'}">${esc(d)}</span>` : '');
  const SYM = { TRY: '₺', USD: '$', EUR: '€' };
  const ham = (c, r) => (c.get ? c.get(r) : r[c.k]);
  // Süzme ve sıralama metni
  function metin(c, r) {
    const v = ham(c, r);
    if (v === undefined || v === null || v === '') return '';
    if (c.t === 'num' || c.t === 'para') return fmt2.format(v) + (c.t === 'para' ? ' ' + (SYM[r.para || 'TRY']) : '');
    if (c.t === 'adet') return String(v);
    if (c.t === 'yuzde') return '%' + fmt2.format(v);
    if (c.t === 'tarih') return fmtDate(String(v).slice(0, 10)) + String(v).slice(10).replace('T', ' ');
    if (c.t === 'bool') return v ? 'Evet' : 'Hayır';
    return String(v);
  }
  const hucre = (c, r) => (c.t === 'durum' ? rozet(ham(c, r)) : c.html ? c.html(r) : esc(metin(c, r)));
  const sayi = (c) => c.t === 'num' || c.t === 'para' || c.t === 'yuzde' || c.t === 'adet';

  /* ---------- Filtre alanları ---------- */
  const lkBox = (id, label, req, val = '') => `<div class="input-group lk"><input class="input${req ? ' req' : ''}" id="${id}" data-lk="${id}" value="${esc(val)}" autocomplete="off" aria-label="${esc(label)}"><button type="button" class="input-group__btn" data-lk-btn aria-label="${esc(label)} listesini aç">${ic('more')}</button></div>`;
  const oku = (id, label, lk) => `<input class="input" ${lk ? `data-lk-name="${id}"` : `id="${id}"`} readonly tabindex="-1" aria-label="${esc(label)}">`;
  // Kısa listeler kod kutusu yerine açılır seçim olur
  const duz = (a) => (a.t === 'lk' && Array.isArray(a.ops) && a.ops.length <= 8 ? { ...a, t: 'sec', ops: [...(a.req ? [] : [{ v: '', n: 'Tümü' }]), ...a.ops] } : a);
  const secenek = (a) => a.ops.map((o) => `<option value="${esc(o.v ?? o)}">${esc(o.n ?? o)}</option>`).join('');
  const gunEkle = (n) => O.iso(new Date(Date.now() + n * 864e5));
  const HAZIR = () => { const t = O.today(), y = t.slice(0, 4), d = new Date(), o = new Date(d.getFullYear(), d.getMonth() - 1, 1), os = new Date(d.getFullYear(), d.getMonth(), 0); return [['Bugün', t, t], ['Son 7 gün', gunEkle(-6), t], ['Son 30 gün', gunEkle(-30), t], ['Bu ay', t.slice(0, 8) + '01', t], ['Geçen ay', O.iso(o), O.iso(os)], ['Bu yıl', y + '-01-01', t], ['Tüm tarihler', '', '']]; };
  const inp = (i, tp, l) => `<input class="input" id="${i}" type="${tp}" autocomplete="off" aria-label="${esc(l)}">`;
  // Araç çubuğundaki alan
  function cubukHtml(a, adli) {
    const id = 'f_' + a.k;
    if (a.t === 'tarih2') return `<div class="dropdown ek-tarih"><button class="btn btn--sm" type="button" data-dropdown aria-haspopup="true" aria-expanded="false" aria-label="${esc(a.ad)}">${ic('calendar')}${adli === true ? `<em class="ek-tarih__ad">${esc(a.ad)}</em>` : ''}<span data-tarih="${a.k}"></span>${ic('chevron-down', 'ic--xs')}</button><div class="menu ek-tarih__menu"><div class="menu__title">${esc(a.ad)}</div><div class="ek-tarih__hazir">${HAZIR().map(([n], i) => `<button type="button" data-hazir="${a.k}:${i}">${n}</button>`).join('')}</div><div class="ek-tarih__ozel"><label>Başlangıç${inp(id, 'date', a.ad + ' başlangıç')}</label><label>Bitiş${inp(id + '2', 'date', a.ad + ' bitiş')}</label></div></div></div>`;
    if (a.t === 'tarih') return `<label class="ek-fil"><span>${esc(a.ad)}</span><input type="date" id="${id}"></label>`;
    if (a.t === 'sec') return `<label class="ek-fil"><span>${esc(a.ad)}</span><select id="${id}">${secenek(a)}</select></label>`;
    if (a.t === 'coklu') return `<div class="dropdown"><button class="btn btn--sm" type="button" data-dropdown aria-haspopup="true" aria-expanded="false">${ic('layers')}<span data-coklu="${a.k}"></span>${ic('chevron-down', 'ic--xs')}</button><div class="menu menu--checks"><div class="menu__title">${esc(a.ad)}</div>${a.ops.map((o) => `<label><input type="checkbox" id="f_${o.k}">${esc(o.ad)}</label>`).join('')}</div></div>`;
    if (a.t === 'lk') return `<div class="ek-fil ek-fil--lk"><label for="${id}">${esc(a.ad)}</label>${lkBox(id, a.ad)}<b data-lkad="${a.k}"></b></div>`;
    if (a.t === 'sw') return `<label class="switch"><input type="checkbox" id="${id}"><span class="switch__track" aria-hidden="true"></span><span>${esc(a.ad)}</span></label>`;
    return '';
  }
  // "Filtreler" panelindeki alan
  function panelHtml(a) {
    const id = 'f_' + a.k, sar = (x) => `<div class="ek-alan"><label class="form__label" for="${id}">${esc(a.ad)}</label>${x}</div>`, iki = (x, y) => sar(`<div class="ek-iki">${x}<span>–</span>${y}</div>`);
    switch (a.t) {
      case 'lk': return sar(lkBox(id, a.ad));
      case 'lk2': return iki(lkBox(id, a.ad + ' başlangıç'), lkBox(id + '2', a.ad + ' bitiş'));
      case 'metin2': return iki(inp(id, 'text', a.ad + ' en az'), inp(id + '2', 'text', a.ad + ' en çok'));
      case 'metin': return sar(inp(id, 'text', a.ad));
      case 'sec': return sar(`<div class="select"><select id="${id}">${secenek(a)}</select></div>`);
      case 'sw': return `<div class="ek-alan ek-alan--sw">${cubukHtml(a)}</div>`;
      default: return '';
    }
  }

  function kur(d) {
    const alan = (d.alan || []).map(duz), kolon = d.kolon || [], sekme = d.sekme || [], ANAHTAR = document.body.dataset.ekran;
    const gizli = new Set(read(`girus.kolon2.${ANAHTAR}`, null) || kolon.filter((c) => c.gizli).map((c) => c.k));
    const onde = alan.filter((a) => a.on || a.t === 'tarih2' || a.t === 'coklu'), panelde = alan.filter((a) => !onde.includes(a));
    const DG = d.dugme || [], ust = DG.filter((b) => !b.secim && !b.tek), toplu = DG.filter((b) => b.secim), tekli = DG.filter((b) => b.tek), satirda = tekli.filter((b) => !b.panelde);
    let rows = [], shown = [], sayfa = 1, cur = null, sirala = null, aktifSekme = sekme.length ? sekme[0].id : null, q = '', kolSuz = false;
    const sec = new Set(), kimlik = new WeakMap(); let sayac = 0;
    const kid = (r) => { if (!kimlik.has(r)) kimlik.set(r, String(r.id ?? '') + '#' + (r._k ?? (r.id === undefined ? ++sayac : ''))); return kimlik.get(r); };
    const btn = (b) => `<button class="btn${b.cls ? ' ' + b.cls : ''}" type="button" data-is="${b.id}">${b.ikon ? ic(b.ikon, '') : ''}<span>${esc(b.ad)}</span></button>`;

    $('#page').innerHTML = `
      <div class="page-head">
        <div class="page-head__title"><span class="page-head__icon">${ic(d.ikon || 'receipt', '')}</span><div><h1>${esc(d.baslik)}</h1><p>${esc(d.aciklama || '')}</p></div></div>
        <div class="page-head__actions">${d.basHtml || ''}${ust.map(btn).join('')}</div>
      </div>
      ${d.uyari ? `<div class="ms-strip ms-strip--warn hz-strip">${ic('alert', '')}<div>${esc(d.uyari)}</div></div>` : ''}
      <div class="ms-strip hz-strip" id="ekSonuc" role="status" hidden></div>
      ${d.ozet ? '<div class="ek-ozet" id="ekOzet" aria-live="polite"></div>' : ''}
      ${d.ustHtml || ''}
      ${kolon.length ? `<section class="card card--table ek-liste" id="ekListe" aria-label="${esc(d.baslik)}">
        ${sekme.length ? `<div class="ek-sekme" role="tablist" aria-label="Liste">${sekme.map((x) => `<button type="button" role="tab" data-sekme="${x.id}">${esc(x.ad)}<span class="ek-sekme__n"></span></button>`).join('')}</div>` : ''}
        <div class="ek-cubuk">
          <label class="search ek-ara"${d.sade ? ' hidden' : ''}>${ic('search')}<input type="search" id="ekAra" placeholder="${esc(d.araIpucu || 'Listede ara')}" aria-label="Listede ara"></label>
          ${onde.map((a) => cubukHtml(a, onde.filter((x) => x.t === 'tarih2').length > 1)).join('')}
          ${panelde.length ? `<button class="btn btn--sm" type="button" id="ekFiltre" aria-expanded="false" aria-controls="ekPanel">${ic('filter')}Filtreler<span class="ek-rozet" id="ekFilN" hidden></span></button>` : ''}
          <button class="ek-etiket__t" type="button" id="ekSifir" data-kaldir="*" hidden>Temizle</button>
          <div class="ek-araclar">${d.cubukHtml || ''}
          <button class="btn btn--icon btn--sm" type="button" id="ekKolSuz"${d.sade ? ' hidden' : ''} aria-pressed="false" title="Kolonlarda ara" aria-label="Kolonlarda ara">${ic('kolon-ara')}</button>
          <div class="dropdown"${d.sade ? ' hidden' : ''}><button class="btn btn--icon btn--sm" type="button" data-dropdown aria-haspopup="true" aria-expanded="false" aria-label="Kolonları seç" title="Kolonları seç">${ic('columns')}</button><div class="menu menu--right menu--checks ek-kolonlar"><div class="menu__title">Kolonlar</div>${kolon.map((c) => `<label><input type="checkbox" data-kol="${c.k}"${gizli.has(c.k) ? '' : ' checked'}>${esc(c.ad)}</label>`).join('')}</div></div></div>
        </div>
        ${panelde.length ? `<div class="ek-panel" id="ekPanel" hidden><div class="ek-panel__ic">${panelde.map(panelHtml).join('')}</div></div>` : ''}
        <div class="ek-etiket" id="ekEtiket" hidden></div>
        <div class="table-wrap ek-wrap"><table class="lines ms-table irs-table ek-table" id="ekTablo"></table></div>
        <nav class="pager" aria-label="Sayfalar"><span class="pager__info" id="ekBilgi" aria-live="polite"></span><label class="pager__size">Sayfa başına <span class="select"><select id="ekBoy"><option selected>10</option><option>25</option><option>50</option><option>100</option></select></span></label><div class="pager__nav" id="ekNav"></div></nav>
        ${toplu.length ? `<div class="ek-secbar" id="ekSecbar" role="region" aria-label="Seçili kayıtlar" hidden><b id="ekSecN"></b><span id="ekSecT"></span><span class="card__foot-gap"></span><button class="btn btn--sm" type="button" id="ekSecX">Seçimi kaldır</button>${toplu.map(btn).join('').replace(/class="btn/g, 'class="btn btn--sm')}</div>` : ''}
      </section>` : ''}
      ${d.altHtml || ''}`;

    /* ---------- Filtre değerleri ---------- */
    let panel = null, yaziliyor = false;
    const lk = lookup({
      optionsOf: (i) => { const k = i.dataset.lk; if (panel && panel.ops && panel.ops[k]) return panel.ops[k](i); const a = alan.find((x) => 'f_' + x.k === k || 'f_' + x.k + '2' === k); return a ? (typeof a.ops === 'function' ? a.ops(ctx) : a.ops) : []; },
      onPick: (i, o) => { if (panel && i.closest('.drawer, .ek-modal')) { if (panel.sec) panel.sec(i, o); } else if (!yaziliyor) uygula(); },
    });
    const val = (id) => { const el = $('#' + id); return el ? el.value.trim() : ''; };
    const cift = (a) => ['lk2', 'tarih2', 'metin2'].includes(a.t);
    function degerler() {
      const f = {};
      alan.forEach((a) => { const id = 'f_' + a.k; if (a.t === 'coklu') a.ops.forEach((o) => { f[o.k] = $('#f_' + o.k).checked; }); else f[a.k] = a.t === 'sw' ? $('#' + id).checked : cift(a) ? [val(id), val(id + '2')] : val(id); });
      return f;
    }
    const varsayilan = () => Object.fromEntries(alan.flatMap((a) => { if (a.t === 'coklu') return a.ops.map((o) => [o.k, !!o.def]); const v = typeof a.def === 'function' ? a.def() : a.def; return [[a.k, a.t === 'sw' ? !!v : cift(a) ? v || ['', ''] : v ?? (a.t === 'sec' ? a.ops[0].v ?? a.ops[0] : '')]]; }));
    function yaz(f) {
      yaziliyor = true;
      const koy = (i, x) => { const el = $('#' + i); if (!el) return; el.classList.remove('is-invalid'); if (el.dataset.lk) lk.setById(i, x || ''); else el.value = x ?? ''; };
      alan.forEach((a) => { const id = 'f_' + a.k; if (a.t === 'coklu') return a.ops.forEach((o) => { $('#f_' + o.k).checked = !!f[o.k]; }); if (f[a.k] === undefined) return; if (a.t === 'sw') $('#' + id).checked = !!f[a.k]; else if (cift(a)) { koy(id, f[a.k][0]); koy(id + '2', f[a.k][1]); } else koy(id, f[a.k]); });
      yaziliyor = false;
    }
    // Araç çubuğundaki bir filtre ya da arama varsayılandan farklı mı
    const degisik = () => { const v0 = varsayilan(), f = ctx.f; return !!q || onde.some((a) => (a.t === 'coklu' ? a.ops.some((o) => f[o.k] !== v0[o.k]) : JSON.stringify(f[a.k]) !== JSON.stringify(v0[a.k]))); };
    const sifirDurum = () => { const b = $('#ekSifir'); if (b) b.hidden = !$('#ekEtiket').hidden || !degisik(); };
    const araMetni = (a, v) => { const g = a.t === 'tarih2' ? fmtDate : (x) => x; if (!v[0] && !v[1]) return a.t === 'tarih2' ? 'Tüm tarihler' : ''; return v[0] && v[1] ? (v[0] === v[1] ? g(v[0]) : `${g(v[0])} – ${g(v[1])}`) : v[0] ? `${g(v[0])} sonrası` : `${g(v[1])} öncesi`; };
    // Araç çubuğu yazıları ve etkin filtre etiketleri
    function etiketler() {
      const f = ctx.f, v0 = varsayilan();
      onde.forEach((a) => {
        if (a.t === 'lk') { const o = (typeof a.ops === 'function' ? a.ops(ctx) : a.ops).find((y) => y.v === f[a.k]); $(`[data-lkad="${a.k}"]`).textContent = o ? o.n : ''; }
        if (a.t === 'tarih2') { const h = HAZIR().find(([, x, y]) => x === f[a.k][0] && y === f[a.k][1]); $(`[data-tarih="${a.k}"]`).textContent = h ? h[0] : araMetni(a, f[a.k]); $$(`[data-hazir^="${a.k}:"]`).forEach((b) => b.setAttribute('aria-pressed', String(!!h && b.textContent === h[0]))); }
        if (a.t === 'coklu') { const s = a.ops.filter((o) => f[o.k]).map((o) => o.ad); $(`[data-coklu="${a.k}"]`).textContent = `${a.ad}: ${s.length ? s.join(', ') : 'yok'}`; }
      });
      const l = panelde.filter((a) => JSON.stringify(f[a.k]) !== JSON.stringify(v0[a.k])).map((a) => { const v = f[a.k]; let m = a.t === 'sw' ? (v ? a.ad : `${a.ad}: hayır`) : null; if (!m) { let x = cift(a) ? araMetni(a, v) : v; if (a.t === 'sec') { const o = a.ops.find((y) => (y.v ?? y) === v); x = o ? o.n ?? o : v; } if (a.t === 'lk') { const o = (typeof a.ops === 'function' ? a.ops(ctx) : a.ops).find((y) => y.v === v); x = o ? o.n : v; } m = `${a.ad}: ${x || 'Tümü'}`; } return `<span class="ek-etiket__o">${esc(m)}<button type="button" data-kaldir="${a.k}" aria-label="${esc(a.ad)} filtresini kaldır">${ic('x', 'ic--xs')}</button></span>`; });
      const el = $('#ekEtiket'); if (!el) return; el.hidden = !l.length; el.innerHTML = l.length ? l.join('') + '<button type="button" class="ek-etiket__t" data-kaldir="*">Filtreleri temizle</button>' : '';
      const n = $('#ekFilN'); if (n) { n.hidden = !l.length; n.textContent = l.length; }
      sifirDurum();
    }

    /* ---------- Liste ---------- */
    const gor = () => (d.kolonlar ? d.kolonlar(ctx.f, aktifSekme) : kolon).filter((c) => !gizli.has(c.k));
    const suz = {}, secTip = (c) => c.sec || c.t === 'durum' || c.t === 'bool';
    let isW = 0;
    // İşlem kolonu, satırlarda aynı anda görünen en geniş düğme takımı kadar yer kaplar
    const isGenis = () => (satirda.length ? rows.reduce((m, r) => Math.max(m, satirda.filter((b) => !b.uygun || b.uygun(r)).reduce((t, b) => t + (b.kisa ? 40 : 46 + b.ad.length * 6.6), 16)), 0) : 0);
    function basligi() {
      isW = isGenis(); if (isW <= 16) isW = 0;
      const g = gor(), T = $('#ekTablo');
      T.style.minWidth = (d.secim ? 44 : 0) + isW + g.reduce((s, c) => s + (c.w || 130), 0) + 'px';
      T.innerHTML = `<colgroup>${d.secim ? '<col style="width:44px">' : ''}${g.map((c) => `<col style="width:${c.w || 130}px">`).join('')}${isW ? `<col style="width:${isW}px">` : ''}</colgroup>
        <thead><tr>${d.secim ? '<th class="col-check"><input type="checkbox" id="ekHepsi" aria-label="Listedekilerin tümünü seç" title="Tümünü seç"></th>' : ''}${g.map((c) => `<th class="${sayi(c) ? 'col-num' : ''}" data-sirala="${c.k}" tabindex="0"${sirala && sirala.k === c.k ? ` aria-sort="${sirala.y > 0 ? 'ascending' : 'descending'}"` : ''} title="${esc(c.ad)} · sıralamak için tıklayın">${esc(c.ad)}</th>`).join('')}${isW ? '<th class="ek-son"><span class="sr-only">İşlemler</span></th>' : ''}</tr>
        ${kolSuz ? `<tr class="col-filter">${d.secim ? '<th></th>' : ''}${g.map((c) => `<th>${secTip(c) ? `<div class="select"><select class="col-filter__in" data-suz="${c.k}" aria-label="${esc(c.ad)} filtresi"></select></div>` : `<input class="input col-filter__in" data-suz="${c.k}" value="${esc(suz[c.k] || '')}" aria-label="${esc(c.ad)} kolonunda ara" autocomplete="off">`}</th>`).join('')}${isW ? '<th class="ek-son"></th>' : ''}</tr>` : ''}</thead><tbody></tbody><tfoot></tfoot>`;
      $$('select[data-suz]', T).forEach((el) => { const c = g.find((x) => x.k === el.dataset.suz), v = suz[c.k] || ''; const l = [...new Set(rows.map((r) => metin(c, r)).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr')); if (v && !l.includes(v)) l.push(v); el.innerHTML = '<option value="">Tümü</option>' + l.map((x) => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join(''); });
    }
    function ciz() {
      if (!kolon.length) return;
      const g = gor(), aktif = kolSuz ? Object.entries(suz).filter(([, v]) => v) : [], K = (k) => g.find((c) => c.k === k), n0 = norm(q);
      shown = rows.filter((r) => (!d.gizle || n0 || aktif.length || !d.gizle(r)) && (!n0 || kolon.some((c) => norm(metin(c, r)).includes(n0))) && aktif.every(([k, v]) => { const c = K(k); return !c || (secTip(c) ? metin(c, r) === v : norm(metin(c, r)).includes(norm(v))); }));
      if (sirala && K(sirala.k)) { const c = K(sirala.k); shown = [...shown].sort((a, b) => { const x = ham(c, a), y = ham(c, b); return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), 'tr')) * sirala.y; }); }
      const boy = d.sade ? 1e4 : +$('#ekBoy').value, say = Math.max(1, Math.ceil(shown.length / boy)); sayfa = Math.min(Math.max(1, sayfa), say);
      const pg = shown.slice((sayfa - 1) * boy, sayfa * boy);
      if (cur && !rows.includes(cur)) cur = null;
      const bosluk = g.length + (d.secim ? 1 : 0) + (isW ? 1 : 0), suzulu = n0 || aktif.length || !$('#ekEtiket').hidden || degisik(); sifirDurum();
      $('#ekTablo tbody').innerHTML = pg.length ? pg.map((r, i) => { const neden = d.secilemez && d.secilemez(r), gr = d.grup && !sirala && d.grup(r), gb = gr && (!i || d.grup(pg[i - 1]).k !== gr.k) ? `<tr class="ek-grup"><td colspan="${bosluk}">${gr.html}</td></tr>` : ''; return `${gb}<tr data-r="${esc(kid(r))}" class="${sec.has(r) ? 'is-selected' : ''}${d.sinif ? ' ' + (d.sinif(r) || '') : ''}" tabindex="0">${d.secim ? `<td class="col-check"><input type="checkbox" data-sec aria-label="Satırı seç"${sec.has(r) ? ' checked' : ''}${neden ? ` disabled title="${esc(neden)}"` : ''}></td>` : ''}${g.map((c) => `<td class="${sayi(c) ? 'num' : ''}" title="${esc(metin(c, r))}">${hucre(c, r)}</td>`).join('')}${isW ? `<td class="ek-son">${satirDg(r)}</td>` : ''}</tr>`; }).join('')
        : `<tr class="empty"><td colspan="${bosluk}"><div class="empty-state"><strong>${suzulu ? 'Aramanıza uyan kayıt yok' : esc((d.bos && d.bos(aktifSekme)) || 'Kayıt yok')}</strong><p>${suzulu ? '<button type="button" class="ek-link" data-kaldir="*">Aramayı ve filtreleri temizle</button>' : onde.some((a) => a.t === 'tarih2') ? 'Daha geniş bir tarih aralığı deneyebilirsiniz.' : ''}</p></div></td></tr>`;
      const tk = g.filter((c) => c.top);
      // Toplam: her para birimi kendi satırında, rakamlar kendi kolonunun altında sağa yaslı
      const pMap = (c) => { const m = {}; shown.forEach((r) => { const p = r.para || 'TRY'; m[p] = (m[p] || 0) + (ham(c, r) || 0); }); return m; };
      const paraK = g.filter((c) => c.top && !c.topla && c.t === 'para'), pm = new Map(paraK.map((c) => [c, pMap(c)]));
      const birim = [...new Set(paraK.flatMap((c) => Object.keys(pm.get(c))))].sort((a, b) => (a === 'TRY' ? -1 : b === 'TRY' ? 1 : 0));
      const satirlar = birim.length ? birim : [null], cok = birim.length > 1;
      // Tek para kolonu ve birden çok para birimi: tek satır; tutarlar yan yana, kolonun sağ kenarına yaslı
      const pj = cok && paraK.length === 1 ? g.indexOf(paraK[0]) : -1;
      const tekSatir = pj > 0 && !g.some((c, i) => c.top && i < pj && c !== paraK[0]);
      const tamSatir = tekSatir && !g.some((c, i) => c.top && i > pj);
      $('#ekTablo tfoot').innerHTML = !(tk.length && shown.length > 1) ? '' : tamSatir
        ? `<tr class="ek-top ek-top--tek"><td colspan="${bosluk}"><div class="ek-top__lw"><b>Toplam</b><span class="ek-top__v">${birim.map((p) => `<span>${fmt2.format(pm.get(paraK[0])[p])}\u00a0${SYM[p]}</span>`).join('')}</span></div></td></tr>`
        : tekSatir
        ? `<tr class="ek-top ek-top--tek">${d.secim ? '<td></td>' : ''}<td colspan="${pj + 1}" class="num"><div class="ek-top__lw"><b>Toplam</b><span class="ek-top__v">${birim.map((p) => `<span>${fmt2.format(pm.get(paraK[0])[p])}\u00a0${SYM[p]}</span>`).join('')}</span></div></td>${g.slice(pj + 1).map((c) => (c.top ? `<td class="num">${c.topla ? metin({ ...c, get: null, k: 'x' }, { x: c.topla(shown) }) : fmt2.format(shown.reduce((s, r) => s + (ham(c, r) || 0), 0))}</td>` : '<td></td>')).join('')}${isW ? '<td class="ek-son"></td>' : ''}</tr>`
        : satirlar.map((p, si) => `<tr class="ek-top${si ? ' ek-top--ek' : ''}">${d.secim ? '<td></td>' : ''}${g.map((c, i) => {
        if (i === 0) return `<td class="ek-top__l"><div class="ek-top__lw"><b>${si ? '' : 'Toplam'}</b>${cok ? `<span class="ek-top__p">${esc(p)}</span>` : ''}</div></td>`;
        if (!c.top) return '<td></td>';
        if (c.t === 'para' && !c.topla) { const m = pm.get(c), x = p ? m[p] : undefined; return `<td class="num">${x === undefined ? '' : `${fmt2.format(x)}\u00a0${SYM[p]}`}</td>`; }
        if (si) return '<td></td>';
        if (c.topla) return `<td class="num">${metin({ ...c, get: null, k: 'x' }, { x: c.topla(shown) })}</td>`;
        return `<td class="num">${fmt2.format(shown.reduce((s, r) => s + (ham(c, r) || 0), 0))}</td>`;
      }).join('')}${isW ? '<td class="ek-son"></td>' : ''}</tr>`).join('');
      const a = shown.length ? (sayfa - 1) * boy + 1 : 0;
      $('#ekBilgi').innerHTML = shown.length ? `<b>${a}–${Math.min(sayfa * boy, shown.length)}</b> / ${shown.length} kayıt` : '0 kayıt';
      const nums = [...new Set([1, sayfa - 1, sayfa, sayfa + 1, say])].filter((p) => p >= 1 && p <= say).sort((x, y) => x - y); let h = '', o = 0;
      nums.forEach((p) => { if (p - o > 1) h += '<span class="pager__gap">…</span>'; h += `<button type="button" class="pager__num${p === sayfa ? ' is-current' : ''}" data-sayfa="${p}"${p === sayfa ? ' aria-current="page"' : ''}>${p}</button>`; o = p; });
      $('.ek-liste .pager').classList.toggle('is-tek', shown.length <= 10); $('.ek-liste .pager').hidden = !!d.sade; $('#ekNav').hidden = say <= 1;
      $('#ekNav').innerHTML = `<button class="pager__btn" type="button" data-sayfa="${sayfa - 1}"${sayfa <= 1 ? ' disabled' : ''} aria-label="Önceki sayfa">${ic('chevron-left')}</button><div class="pager__pages">${h}</div><button class="pager__btn" type="button" data-sayfa="${sayfa + 1}"${sayfa >= say ? ' disabled' : ''} aria-label="Sonraki sayfa">${ic('chevron-right')}</button>`;
      secDurum();
      if (d.ozet) { const x = d.ozet(shown, ctx.f) || []; $('#ekOzet').hidden = !x.length; $('#ekOzet').innerHTML = x.map(([m, y]) => `<div><span>${esc(m)}</span><b>${esc(y)}</b></div>`).join(''); }
    }
    const uygunDg = (r) => tekli.filter((b) => !b.uygun || b.uygun(r));
    const satirDg = (r) => uygunDg(r).filter((b) => !b.panelde).map((b) => `<button class="btn btn--sm ek-sdg" type="button" data-satir="${b.id}"${b.kisa ? ` title="${esc(b.ad)}" aria-label="${esc(b.ad)}"` : ''}>${b.ikon ? ic(b.ikon) : ''}${b.kisa ? '' : `<span>${esc(b.ad)}</span>`}</button>`).join('');
    const secili = () => rows.filter((r) => sec.has(r));
    function secDurum() {
      const bar = $('#ekSecbar'); if (!d.secim) return;
      const s = secili(), h = $('#ekHepsi'), uy = shown.filter((r) => !(d.secilemez && d.secilemez(r)));
      if (h) { h.checked = !!uy.length && uy.every((r) => sec.has(r)); h.indeterminate = !h.checked && s.length > 0; h.disabled = !uy.length; }
      if (!bar) return; bar.hidden = !s.length; $('#ekSecN').textContent = `${s.length} kayıt seçildi`;
      const p = kolon.find((c) => c.t === 'para' && c.top), m = {}; if (p) s.forEach((r) => { const x = r.para || 'TRY'; m[x] = (m[x] || 0) + (ham(p, r) || 0); });
      $('#ekSecT').textContent = p ? Object.entries(m).map(([x, y]) => O.money(y, x)).join(' + ') : '';
      toplu.forEach((b) => { $(`#ekSecbar [data-is="${b.id}"]`).hidden = !!b.sekme && !b.sekme.includes(aktifSekme); });
    }
    // Filtreleri okur, sekme sayılarını ve listeyi tazeler
    const yetkili = (l) => (window.TANIM && window.TANIM.veriSuz ? window.TANIM.veriSuz(l) : l); // veri yetkisi
    function uygula(koru) {
      const kart = $('#ekListe'); if (kart && $$('.ek-cubuk .is-invalid, .ek-panel .is-invalid', kart).length) return false;
      ctx.f = degerler();
      const ters = alan.find((a) => a.t === 'tarih2' && ctx.f[a.k][0] && ctx.f[a.k][1] && ctx.f[a.k][0] > ctx.f[a.k][1]);
      if (ters) { $('#f_' + ters.k + '2').classList.add('is-invalid'); toast('Bitiş tarihi başlangıçtan önce olamaz', 'error'); return false; }
      const eski = new Set([...sec].map(kid));
      if (sekme.length) { const l = Object.fromEntries(sekme.map((x) => [x.id, yetkili(d.veri(ctx.f, x.id, ctx))])); rows = l[aktifSekme]; sekme.forEach((x) => { const b = $(`[data-sekme="${x.id}"]`), on = x.id === aktifSekme; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; b.querySelector('.ek-sekme__n').textContent = l[x.id].length; b.classList.toggle('is-uyari', !!x.uyari && l[x.id].length > 0); }); } else rows = d.veri ? yetkili(d.veri(ctx.f, null, ctx)) : [];
      sec.clear(); if (koru) rows.forEach((r) => { if (eski.has(kid(r)) && !(d.secilemez && d.secilemez(r))) sec.add(r); }); else sayfa = 1;
      etiketler(); if (kolon.length) { basligi(); ciz(); }
      if (d.listelendi) d.listelendi(ctx);
      return true;
    }
    const bul = (tr) => shown.find((r) => kid(r) === tr.dataset.r);

    /* ---------- Yan panel ve onay penceresi ---------- */
    let donus = null;
    function kapat() { const el = $('.ek-ust'); if (!el) return; lk.close(); const p = panel; panel = null; $$('.ek-ust').forEach((x) => x.remove()); if (donus && donus.isConnected) donus.focus({ preventScroll: true }); if (p && p.kapandi) p.kapandi(); }
    const cisBtn = (b) => `<button class="btn ${b.cls || ''}" type="button" data-cis="${b.id}">${b.ikon ? ic(b.ikon, '') : ''}<span>${esc(b.ad)}</span></button>`;
    const digerMenu = (l) => (l.length ? `<div class="dropdown ek-diger"><button class="btn" type="button" data-dropdown aria-haspopup="true" aria-expanded="false"><span>Diğer</span>${ic('chevron-down', 'ic--xs')}</button><div class="menu menu--right menu--ust">${l.map((b) => `<button type="button" data-cis="${b.id}">${b.ikon ? ic(b.ikon) : ''}${esc(b.ad)}</button>`).join('')}</div></div>` : '');
    // p: { baslik, alt, html, sekme: [{ id, ad, ciz: (el) => {} }], dugme, ops, sec, islem: { id: (panel) => {} }, genis, modal, acildi, kapandi }
    function cekmece(p) {
      const d0 = panel ? donus : document.activeElement; if (panel) panel.kapandi = null; kapat(); donus = d0; panel = p; const vaz = p.dugme && p.dugme.length;
      document.body.insertAdjacentHTML('beforeend', `<div class="ms-backdrop is-open ek-ust" id="ekPerde"></div><aside class="${p.modal ? 'ek-modal' : `drawer is-open ${p.genis || p.sekme ? 'ms-drawer' : 'ek-drawer'}`} ek-ust" id="ekCekmece" role="dialog" aria-modal="true" aria-labelledby="ekCekBaslik">
        <header class="drawer__head"><div class="drawer__heading"><h2 id="ekCekBaslik">${esc(p.baslik)}</h2>${p.alt ? `<p>${esc(p.alt)}</p>` : ''}</div>${p.modal ? '' : `<div class="drawer__tools"><button class="btn btn--icon btn--sm" type="button" data-kapat aria-label="Kapat" title="Kapat (Esc)">${ic('x')}</button></div>`}</header>
        ${p.sekme ? `<div class="ek-sekme" role="tablist">${p.sekme.map((x) => `<button type="button" role="tab" data-psekme="${x.id}">${esc(x.ad)}</button>`).join('')}</div>` : ''}
        <div class="drawer__body">${p.html || ''}</div>
        ${vaz ? `<div class="drawer__foot ms-drawer__foot">${p.dugme.filter((b) => b.yer === 'sol').map(cisBtn).join('')}<span class="card__foot-gap"></span><button class="btn" type="button" data-kapat>${p.bilgi ? 'Kapat' : 'Vazgeç'}</button>${digerMenu(p.dugme.filter((b) => b.yer === 'menu'))}${p.dugme.filter((b) => !b.yer).map(cisBtn).join('')}</div>` : ''}</aside>`);
      const el = $('#ekCekmece'), govde = $('.drawer__body', el);
      const sekmeAc = (id) => { $$('[data-psekme]', el).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.psekme === id))); p.sekme.find((x) => x.id === id).ciz(govde); govde.scrollTop = 0; };
      const adlar = () => $$('[data-lk]', el).forEach((i) => { if (i.value && p.ops) { const x = p.ops[i.dataset.lk](i).find((o) => o.v === i.value), nm = $(`[data-lk-name="${i.id}"]`); if (nm) nm.value = x ? x.n : ''; } });
      if (p.sekme) sekmeAc(p.acik || p.sekme[0].id); adlar();
      el.addEventListener('click', (e) => { if (e.target.closest('[data-kapat]')) return kapat(); const s = e.target.closest('[data-psekme]'); if (s) return sekmeAc(s.dataset.psekme); const b = e.target.closest('[data-cis]'); if (b) p.islem[b.dataset.cis](el); });
      el.addEventListener('input', (e) => e.target.classList.remove('is-invalid'));
      if (p.modal) el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input:not([data-lk])')) { e.preventDefault(); p.islem[p.dugme[p.dugme.length - 1].id](el); } });
      $('#ekPerde').addEventListener('click', kapat);
      (govde.querySelector('.input:not([readonly]), textarea') || el.querySelector('[data-cis]:last-child, [data-psekme]') || el.querySelector('[data-kapat]')).focus({ preventScroll: true });
      if (p.acildi) p.acildi(el);
    }
    // Onay ya da kısa bilgi ister; vazgeçilirse null, onaylanırsa { ad: değer } döner
    // s: { baslik, metin, liste, alan: [{ k, ad, t: 'uzun'|'metin'|'sec'|'lk', req, ops, val }], onay, ikon, cls }
    const sor = (s) => new Promise((bitti) => {
      let sonuc = null; const A = s.alan || [];
      cekmece({ modal: true, baslik: s.baslik, ops: Object.fromEntries(A.filter((a) => a.t === 'lk').map((a) => ['s_' + a.k, () => a.ops])),
        html: `${s.metin ? `<p class="ek-modal__m">${esc(s.metin)}</p>` : ''}${s.liste && s.liste.length ? `<ul class="ek-modal__l">${s.liste.slice(0, 4).map((x) => `<li>${esc(x)}</li>`).join('')}${s.liste.length > 4 ? `<li>ve ${s.liste.length - 4} kayıt daha</li>` : ''}</ul>` : ''}${A.map((a) => `<div class="ek-alan"><label class="form__label${a.req ? ' is-required' : ''}" for="s_${a.k}">${esc(a.ad)}</label>${a.t === 'uzun' ? `<div class="textarea"><textarea id="s_${a.k}" rows="3" maxlength="250">${esc(a.val || '')}</textarea></div>` : a.t === 'sec' ? `<div class="select"><select id="s_${a.k}">${a.ops.map((o) => `<option value="${esc(o.v ?? o)}"${(o.v ?? o) === a.val ? ' selected' : ''}>${esc(o.n ?? o)}</option>`).join('')}</select></div>` : a.t === 'lk' ? lkBox('s_' + a.k, a.ad, a.req, a.val) : `<input class="input"${a.t === 'tarih' ? ' type="date"' : ''} id="s_${a.k}" value="${esc(a.val || '')}" autocomplete="off">`}</div>`).join('')}`,
        dugme: [{ id: 'tamam', ad: s.onay || 'Tamam', ikon: s.ikon, cls: s.cls || 'btn--primary' }], kapandi: () => bitti(sonuc),
        islem: { tamam() { const v = Object.fromEntries(A.map((a) => [a.k, val('s_' + a.k)])), b = A.find((a) => (a.req && !v[a.k]) || $('#s_' + a.k).classList.contains('is-invalid')); if (b) { $('#s_' + b.k).classList.add('is-invalid'); $('#s_' + b.k).focus(); return toast(v[b.k] ? `${b.ad} listede yok` : `${b.ad} boş olamaz`, 'error'); } const h = s.kontrol && s.kontrol(v); if (h) return toast(h, 'error'); sonuc = v; kapat(); } } });
    });
    document.addEventListener('keydown', (e) => {
      const el = $('#ekCekmece'); if (!el) return;
      if (e.key === 'Escape' && $('#lkMenu').hidden) kapat();
      if (e.key === 'Tab') { const f = $$('button:not([disabled]), a[href], input:not([disabled]):not([tabindex="-1"]), select, textarea', el), i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } }
    });
    const bilgi = (c) => `<dl class="ek-bilgi">${c.filter(([, v]) => v !== undefined && v !== '' && v !== null).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v && v.html ? v.html : esc(v)}</dd></div>`).join('')}</dl>`;
    // Kolonlar orantılı daralır; son kolondaki tutar panelden taşmaz
    const top = (g) => g.reduce((s, c) => s + (c.w || 110), 0);
    const tablo = (g, l, para) => `<div class="table-wrap ek-wrap ek-panel-tablo"><table class="lines ms-table irs-table ek-table" style="min-width:${Math.round(top(g) * (g.some((c) => c.duzen) ? 1 : 0.9))}px"><colgroup>${g.map((c) => `<col style="width:${((c.w || 110) / top(g) * 100).toFixed(3)}%">`).join('')}</colgroup><thead><tr>${g.map((c) => `<th class="${sayi(c) ? 'col-num' : ''}">${esc(c.ad)}</th>`).join('')}</tr></thead><tbody>${l.length ? l.map((x, i) => `<tr>${g.map((c) => `<td class="${sayi(c) ? 'num' : ''}">${c.duzen ? c.duzen(x, i) : hucre(c, { para, ...x })}</td>`).join('')}</tr>`).join('') : `<tr class="empty"><td colspan="${g.length}"><div class="empty-state"><strong>Kayıt yok</strong></div></td></tr>`}</tbody></table></div>`;
    // Panel altı: Sil solda, asıl işlem (varsa Düzelt) sağda; sığmayanlar "Diğer" menüsünde
    function altDugme(dg, sinir) {
      const sil = dg.filter((b) => b.id === 'sil'), kalan = dg.filter((b) => b.id !== 'sil'), asil = kalan.find((b) => b.id === 'duzelt') || kalan[kalan.length - 1], ara = kalan.filter((b) => b !== asil), menu = ara.length > sinir;
      return [...sil.map((b) => ({ ...b, cls: 'btn--danger-ghost', yer: 'sol' })), ...ara.map((b) => ({ ...b, cls: '', yer: menu ? 'menu' : '' })), ...(asil ? [{ ...asil, cls: 'btn--primary' }] : [])];
    }
    // Satır bilgisi: önce kalemler, sonra bütün alanlar; altta satırın işlemleri
    function incele(r = cur) {
      if (!r) return; cur = r; const g = d.kolonlar ? d.kolonlar(ctx.f, aktifSekme) : kolon, dg = uygunDg(r);
      cekmece({ baslik: r.no || r.ad || r.unvan || d.baslik, alt: [r.cariAd || r.satici, r.tarih && fmtDate(String(r.tarih).slice(0, 10))].filter(Boolean).join(' · '), genis: !!d.detay, bilgi: true,
        html: bilgi(g.filter((c) => c.k !== 'id').map((c) => [c.ad, c.t === 'durum' || c.html ? { html: hucre(c, r) } : metin(c, r)])) + (d.detay ? `<h3 class="form__group">${esc(d.detay.baslik)}</h3>` + tablo(d.detay.kolon, d.detay.veri(r), r.para) : ''),
        dugme: altDugme(dg, d.detay ? 3 : 1), islem: Object.fromEntries(dg.map((b) => [b.id, () => { kapat(); d.islem[b.id](ctx); }])) });
    }
    const ac = (r) => { cur = r; d.ac ? d.ac(r, ctx) : incele(r); };

    const ctx = {
      d, lk, f: {}, get ara() { return aktifSekme; }, get cur() { return cur; }, get rows() { return rows; }, get shown() { return shown; }, secili, degerler, varsayilan, yaz, uygula, gor, metin, ham, sayi, yenile: () => uygula(true),
      sekmeAc: (id) => { aktifSekme = id; uygula(); },
      sonuc(baslik, satirlar = [], link, uyari) {
        const el = $('#ekSonuc'); el.classList.toggle('ms-strip--warn', !!uyari);
        el.innerHTML = `${ic(uyari ? 'alert' : 'check', '')}<div style="flex:1"><b>${esc(baslik)}</b>${satirlar.length ? `<ul>${satirlar.slice(0, 5).map((s) => `<li>${esc(s)}</li>`).join('')}${satirlar.length > 5 ? `<li>ve ${satirlar.length - 5} kayıt daha</li>` : ''}</ul>` : ''}</div>${link ? `<a class="btn btn--sm" href="${link[1]}">${esc(link[0])}</a>` : ''}<button class="btn btn--icon btn--sm ek-kapat" type="button" aria-label="Bildirimi kapat">${ic('x')}</button>`;
        el.hidden = false; el.querySelector('.ek-kapat').addEventListener('click', () => { el.hidden = true; }); if (el.getBoundingClientRect().top < 60) window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      cekmece, kapat, sor, bilgi, tablo, incele, lkBox, oku, satirOf: (el) => { const tr = el.closest('tr[data-r]'); return tr && bul(tr); }, rozet, hucre,
    };

    /* ---------- Olaylar ---------- */
    let t; const gecik = (fn, ms = 200) => { clearTimeout(t); t = setTimeout(fn, ms); };
    alan.forEach((a) => (a.t === 'coklu' ? a.ops.map((o) => 'f_' + o.k) : ['f_' + a.k, 'f_' + a.k + '2']).forEach((id) => { const el = $('#' + id); if (!el || el.dataset.lk) return; if (el.type === 'text') el.addEventListener('input', () => gecik(() => uygula(true))); else el.addEventListener('change', () => { el.classList.remove('is-invalid'); if (a.t === 'tarih2') $('#f_' + a.k + '2').classList.remove('is-invalid'); uygula(true); }); }));
    if (kolon.length) {
      const L = $('#ekListe'), T = $('#ekTablo');
      $('#ekAra').addEventListener('input', () => gecik(() => { q = $('#ekAra').value.trim(); sayfa = 1; ciz(); }, 120));
      L.addEventListener('click', (e) => {
        const s = e.target.closest('[data-sekme]'); if (s) { aktifSekme = s.dataset.sekme; $('#ekSonuc').hidden = true; return uygula(); }
        const h = e.target.closest('[data-hazir]'); if (h) { const [k, i] = h.dataset.hazir.split(':'), [, x, y] = HAZIR()[+i]; $('#f_' + k).value = x; $('#f_' + k + '2').value = y; $('#f_' + k + '2').classList.remove('is-invalid'); h.closest('.dropdown').classList.remove('is-open'); return uygula(true); }
        const x = e.target.closest('[data-kaldir]'); if (x) { const v = varsayilan(), k = x.dataset.kaldir; if (k === '*') { yaz(v); q = ''; $('#ekAra').value = ''; Object.keys(suz).forEach((y) => delete suz[y]); } else yaz({ [k]: v[k] }); return uygula(true); }
      });
      const S = $$('[data-sekme]'); S.forEach((b, i) => b.addEventListener('keydown', (e) => { const n = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (n) { const y = S[(i + n + S.length) % S.length]; y.click(); y.focus(); } }));
      const F = $('#ekFiltre'); if (F) F.addEventListener('click', () => { const p = $('#ekPanel'); p.hidden = !p.hidden; F.setAttribute('aria-expanded', String(!p.hidden)); if (!p.hidden) { const i = p.querySelector('input, select'); if (i) i.focus(); } });
      $('#ekKolSuz').addEventListener('click', (e) => { kolSuz = !kolSuz; e.currentTarget.setAttribute('aria-pressed', String(kolSuz)); basligi(); ciz(); if (kolSuz) { const i = T.querySelector('[data-suz]'); if (i) i.focus(); } });
      T.addEventListener('input', (e) => { const el = e.target.closest('[data-suz]'); if (el) { suz[el.dataset.suz] = el.value.trim(); gecik(() => { sayfa = 1; ciz(); }, 120); } });
      T.addEventListener('change', (e) => {
        if (e.target.id === 'ekHepsi') { shown.forEach((r) => { if (e.target.checked && !(d.secilemez && d.secilemez(r))) sec.add(r); else sec.delete(r); }); return ciz(); }
        if (e.target.matches('[data-sec]')) { const tr = e.target.closest('tr'), r = bul(tr); e.target.checked ? sec.add(r) : sec.delete(r); tr.classList.toggle('is-selected', e.target.checked); secDurum(); }
      });
      const siralaOl = (th) => { const k = th.dataset.sirala; sirala = !sirala || sirala.k !== k ? { k, y: 1 } : sirala.y > 0 ? { k, y: -1 } : null; $$('[data-sirala]', T).forEach((x) => x.removeAttribute('aria-sort')); if (sirala) th.setAttribute('aria-sort', sirala.y > 0 ? 'ascending' : 'descending'); ciz(); };
      T.addEventListener('click', (e) => {
        const th = e.target.closest('[data-sirala]'); if (th) return d.sade ? null : siralaOl(th);
        const tr = e.target.closest('tr[data-r]'); if (!tr || e.target.closest('.col-check, a, input, select, label, .ek-dal')) return;
        const b = e.target.closest('[data-satir]'), r = bul(tr); if (b) { cur = r; return d.islem[b.dataset.satir](ctx); }
        if (String(getSelection())) return; tr.focus({ preventScroll: true }); ac(r);
      });
      T.addEventListener('keydown', (e) => {
        const th = e.target.closest('[data-sirala]'); if (th && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return siralaOl(th); }
        const tr = e.target.closest('tr[data-r]'); if (!tr || e.target !== tr) return;
        if (e.key === 'Enter') { e.preventDefault(); return ac(bul(tr)); }
        if (e.key === ' ' && d.secim) { e.preventDefault(); const c = tr.querySelector('[data-sec]'); if (!c.disabled) c.click(); }
        const n = e.key === 'ArrowDown' ? tr.nextElementSibling : e.key === 'ArrowUp' ? tr.previousElementSibling : null; if (n && n.dataset.r) { e.preventDefault(); n.focus(); }
      });
      $('#ekBoy').addEventListener('change', () => { sayfa = 1; ciz(); });
      $('#ekNav').addEventListener('click', (e) => { const b = e.target.closest('[data-sayfa]'); if (b) { sayfa = +b.dataset.sayfa; ciz(); } });
      if ($('#ekSecX')) $('#ekSecX').addEventListener('click', () => { sec.clear(); ciz(); });
      $('.ek-kolonlar').addEventListener('change', (e) => { const k = e.target.dataset.kol; e.target.checked ? gizli.delete(k) : gizli.add(k); if (!gor().length) { gizli.delete(k); e.target.checked = true; return; } delete suz[k]; write(`girus.kolon2.${ANAHTAR}`, [...gizli]); basligi(); ciz(); });
    }
    $$('[data-is]').forEach((b) => b.addEventListener('click', () => d.islem[b.dataset.is](ctx)));

    yaz(varsayilan()); ctx.f = degerler();
    if (d.kuruldu) d.kuruldu(ctx);
    uygula();
    // Açılışta ilk sekme boşsa kayıt olan ilk sekme gösterilir
    if (sekme.length && !rows.length) { const x = sekme.find((y) => +$(`[data-sekme="${y.id}"] .ek-sekme__n`).textContent > 0); if (x) { aktifSekme = x.id; uygula(); } }
    // Formdan dönüş: ?sec=X kaydı bulunduğu sayfada vurgulanır
    const don = new URLSearchParams(location.search).get('sec');
    if (don && kolon.length) { const ara1 = () => shown.findIndex((r) => String(r.id) === don); let i = ara1(); for (const x of sekme) { if (i >= 0) break; aktifSekme = x.id; uygula(); i = ara1(); } if (i >= 0) { sayfa = Math.floor(i / +$('#ekBoy').value) + 1; ciz(); const tr = $(`#ekTablo tr[data-r^="${don}#"]`); if (tr) { tr.classList.add('is-yeni'); tr.scrollIntoView({ block: 'center' }); tr.focus({ preventScroll: true }); } } }
    shell();
    return ctx;
  }

  window.EKRAN = {
    tanim: (k, f) => { TANIM[k] = f; }, rozet, metin, sayi,
    baslat() { const k = document.body.dataset.ekran; if (TANIM[k]) window.EKRAN.ctx = kur(TANIM[k]()); },
  };
  document.addEventListener('DOMContentLoaded', () => window.EKRAN.baslat());
})();
