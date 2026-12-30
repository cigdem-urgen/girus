/* =========================================================
   girus · Fatura İptal
   Liste: iptal edilen faturalar (sütun filtreleri + sayfalama).
   Form (?yeni / ?id=): fatura seç → neden → (ters kayıt) → İptal Et.
   İptal kaydı silinemez; fatura "İptal" olur, kaydedilen iptal yalnız incelenir.
   ========================================================= */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = (s) => String(s ?? '').toLocaleLowerCase('tr-TR');
  const fmt2 = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtDate = (iso) => (iso ? iso.split('-').reverse().join('.') : '');
  const SYM = { TRY: '₺', USD: '$', EUR: '€' };
  const money = (n, cur = 'TRY') => `${fmt2.format(n || 0)}\u00a0${SYM[cur] || cur}`;
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const FT = window.FATURA, CARI = FT.CARI;
  const KEY = 'girus.faturaIptal.v1';
  const ISYERI = ((l) => { const T = window.TANIM, y = T && T.isyerleri ? T.isyerleri() : []; return [...y, ...l.filter((x) => !y.some((i) => i.v === x.v))]; })([{ v: 'ZDTEST', n: 'ZD TEST FİRMASI' }, { v: 'UYUM01', n: 'UYUMSOFT MERKEZ' }]);
  // e-Fatura mükellefi olan cariler; diğerlerine e-Arşiv düzenlenir
  const eSekil = (cari) => (window.EBELGE.mukellef(cari) ? 'e-Fatura' : 'e-Arşiv');
  const STATE = { Taslak: 'open', Onaylandı: 'done', Gönderildi: 'done' };
  // Alıcıya ulaşmış (onaylanmış/gönderilmiş) e-Fatura yalnız KEP ile iptal edilir
  const kepGerekli = (f) => !!f && eSekil(f.cari) === 'e-Fatura' && (f.durum === 'Onaylandı' || f.durum === 'Gönderildi');

  /* ---------- Kayıtlar ---------- */
  const SEED = [
    { id: 910, iptal: '2026-11-26', faturaId: 52027, no: 'FTS2026000000106', tarih: '2026-11-24', vade: '2026-12-24', cari: '120 1 003', para: 'TRY', mal: 6400, top: 7680,
      edurum: 'Onaylandı', esekil: 'e-Fatura', kaynak: 'Sipariş', isyeri: 'ZDTEST', neden: 'Müşteri siparişi iptal etti; mal sevk edilmedi.', ters: { muh: true, fin: true, stok: false }, kep: '',
      ent: [] },
    { id: 905, iptal: '2026-11-12', faturaId: 51998, no: 'FTS2026000000098', tarih: '2026-11-10', vade: '2026-12-10', cari: '120 1 005', para: 'TRY', mal: 5400, top: 6480,
      edurum: 'Gönderildi', esekil: 'e-Arşiv', kaynak: 'İrsaliye', isyeri: 'ZDTEST', neden: 'Fiyat hatalı girildi, yeniden faturalanacak.', ters: null, kep: '', ent: [] },
    { id: 899, iptal: '2026-10-30', faturaId: 51971, no: 'FTS2026000000087', tarih: '2026-10-28', vade: '2026-11-27', cari: '120 1 001', para: 'TRY', mal: 12800, top: 15360,
      edurum: 'Gönderildi', esekil: 'e-Fatura', kaynak: 'İrsaliye', isyeri: 'ZDTEST', neden: 'Alıcı faturayı KEP ile reddetti (miktar farkı).', ters: { muh: true, fin: true, stok: true },
      kep: 'Kimden: muhasebe@elmasbijuteri.hs01.kep.tr\nKonu: FTS2026000000087 numaralı e-Fatura itirazı\n\nMiktar farkı nedeniyle faturayı kabul etmiyoruz.', ent: [] },
  ];
  SEED.forEach((r) => (r.ent = entegrasyonlar(r)));
  function load() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(s)) return s; } catch (e) { /* yoksay */ } return SEED.map((r) => ({ ...r })); }
  const save = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) { /* yoksay */ } };
  let list = load();

  function entegrasyonlar(r) {
    const y = r.iptal.slice(0, 4), n = String(r.id).padStart(6, '0'), out = [];
    out.push({ tur: 'Fatura İptal Kaydı', no: `FIP${y}${n}`, aciklama: `${r.no} iptal edildi`, tutar: r.top, para: r.para, durum: 'Tamamlandı' });
    out.push(r.esekil === 'e-Fatura'
      ? { tur: 'e-Fatura İptal Bildirimi', no: `KEP${y}${n}`, aciklama: r.kep ? 'KEP e-postası iptal kaydına eklendi' : 'Alıcıya ulaşmamış taslak; GİB bildirimi gerekmez', tutar: null, durum: 'Tamamlandı' }
      : { tur: 'e-Arşiv İptal Bildirimi', no: `EAI${y}${n}`, aciklama: 'GİB portalına iptal bildirildi', tutar: null, durum: 'Tamamlandı' });
    if (r.ters) {
      if (r.ters.muh) out.push({ tur: 'Muhasebe Ters Kaydı', no: `MF${y}${n}`, aciklama: '120 / 600 / 391 hesaplarına ters fiş', tutar: r.top, para: r.para, durum: 'Tamamlandı' });
      if (r.ters.fin) out.push({ tur: 'Finans Ters Kaydı', no: `CH${y}${n}`, aciklama: `${CARI[r.cari] || r.cari} cari hareketi ters çevrildi`, tutar: r.top, para: r.para, durum: 'Tamamlandı' });
      if (r.ters.stok) out.push({ tur: 'Stok Hareket Ters Kaydı', no: `SH${y}${n}`, aciklama: 'Çıkan mallar stoğa geri alındı', tutar: r.mal, para: r.para, durum: 'Tamamlandı' });
    }
    return out;
  }

  /* ---------- Bildirim ---------- */
  const toastEl = $('#toast');
  function toast(msg, kind) {
    toastEl.textContent = msg;
    toastEl.className = 'toast is-visible' + (kind ? ' is-' + kind : '');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => toastEl.classList.remove('is-visible'), 3400);
  }

  // Liste görünümü js/ekran-belgeler.js'tedir
  window.FATURAIPTAL = { load };
  if (!/[?&](yeni|id)\b/.test(location.search)) return;

  /* =========================================================
     FORM
     ========================================================= */
  let rec = null;          // seçilen fatura
  let viewing = null;      // incelenen iptal kaydı
  const iptalEdilebilir = () => FT.load().filter((f) => window.EBELGE.yon(f.hareket) === 'Satış' && f.durum !== 'İptal' && f.isyeri === $('#isyeri').value.trim()
    && !list.some((x) => x.faturaId === f.id));
  function optionsOf(key) {
    if (key === 'isyeri') return ISYERI;
    if (key === 'belge') return iptalEdilebilir().sort((a, b) => b.tarih.localeCompare(a.tarih)).map((f) => ({ v: f.no, n: `${CARI[f.cari] || f.cari} · ${fmtDate(f.tarih)} · ${money(Math.abs(FT.total(f)), f.para)}` }));
    return [];
  }

  /* ---------- Sarı alanlar ---------- */
  const menu = $('#lkMenu');
  let lkInput = null, lkItems = [], lkActive = 0;
  function openList(input) {
    const typed = input.dataset.typed === '1' ? norm(input.value.trim()) : '';
    lkItems = optionsOf(input.dataset.lk).filter((o) => !typed || norm(o.v).includes(typed) || norm(o.n).includes(typed));
    if (!lkItems.length) { closeList(); if (!typed) toast(input.id === 'belge' ? 'İptal edilebilecek fatura yok' : 'Listede kayıt yok'); return; }
    lkInput = input; lkActive = 0;
    menu.innerHTML = lkItems.map((o, i) => `<button type="button" role="option" data-i="${i}" class="${i ? '' : 'is-active'}"><b>${esc(o.v)}</b><span>${esc(o.n)}</span></button>`).join('');
    const r = input.closest('.input-group').getBoundingClientRect();
    Object.assign(menu.style, { left: `${r.left}px`, top: `${r.bottom + 4}px`, minWidth: `${Math.max(r.width, 340)}px`, display: 'block' });
    menu.hidden = false;
  }
  function closeList() { menu.hidden = true; menu.style.display = ''; lkInput = null; }
  const mark = () => $$('button', menu).forEach((b, i) => { b.classList.toggle('is-active', i === lkActive); if (i === lkActive) b.scrollIntoView({ block: 'nearest' }); });
  function pick(i) { const inp = lkInput, o = lkItems[i]; closeList(); setPicked(inp, o); inp.focus(); }
  function setPicked(inp, o) {
    inp.value = o ? o.v : ''; inp.dataset.typed = ''; inp.classList.remove('is-invalid');
    const nm = $(`[data-lk-name="${inp.id}"]`);
    if (nm) nm.value = o ? o.n : '';
    if (inp.id === 'belge') fillFatura(o ? o.v : '');
    if (inp.id === 'isyeri') { setPicked($('#belge'), null); }
  }
  menu.addEventListener('mousedown', (e) => e.preventDefault());
  menu.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) pick(+b.dataset.i); });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lk-btn]');
    if (b) { const inp = document.getElementById(b.dataset.lkBtn); if (inp.readOnly) return; inp.dataset.typed = ''; inp.focus(); openList(inp); return; }
    if (!e.target.closest('#lkMenu')) closeList();
  });
  document.addEventListener('input', (e) => {
    const inp = e.target.closest('[data-lk]');
    if (!inp) return;
    inp.dataset.typed = '1'; inp.classList.remove('is-invalid');
    const nm = $(`[data-lk-name="${inp.id}"]`);
    if (nm) nm.value = '';
    if (inp.id === 'belge') fillFatura('');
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
    const iptalMi = inp.id === 'belge' && FT.load().some((f) => f.no === inp.value.trim() && f.durum === 'İptal');
    toast(iptalMi ? `${inp.value.trim()} zaten iptal edilmiş` : `"${inp.value.trim()}" listede yok`, 'error');
  });

  /* ---------- Fatura bilgileri ---------- */
  function showInfo(r) {
    $('#vCari').value = r ? r.cari : ''; $('#vCariAdi').value = r ? (CARI[r.cari] || '') : '';
    $('#vTarih').value = r ? fmtDate(r.tarih) : ''; $('#vVade').value = r ? fmtDate(r.vade) : '';
    $('#vEDurum').value = r ? (r.edurum || r.durum) : ''; $('#vESekil').value = r ? (r.esekil || eSekil(r.cari)) : '';
    $('#vKaynak').value = r ? (r.kaynak || '') : '';
    $('#vMal').value = r ? money(r.mal ?? Math.abs(FT.net(r)), r.para) : '';
    $('#vGenel').value = r ? money(r.top ?? Math.abs(FT.total(r)), r.para) : '';
  }
  function fillFatura(no) {
    rec = no ? FT.load().find((f) => f.no === no) || null : null;
    showInfo(rec);
    const min = rec ? rec.tarih : '';
    $('#iptalTarih').min = min; $('#iptalTarih').max = today();
    // Alıcıya ulaşmış e-Fatura iptali KEP ile yapılır: o durumda KEP sekmesine geç
    if (kepGerekli(rec)) showTab('kep');
    $('#kepLabel').classList.toggle('is-required', kepGerekli(rec));
  }

  /* ---------- Ters kayıt anahtarları ---------- */
  const SUBS = ['#tersMuh', '#tersFin', '#tersStok'];
  function syncTers() {
    const on = $('#ters').checked, lock = !!viewing;
    SUBS.forEach((s) => { const el = $(s); el.disabled = !on || lock; el.closest('.switch').classList.toggle('is-disabled', !on || lock); if (!on) el.checked = false; });
  }
  $('#ters').addEventListener('change', () => { if ($('#ters').checked) SUBS.forEach((s) => ($(s).checked = true)); syncTers(); resetConfirm(); });
  SUBS.forEach((s) => $(s).addEventListener('change', () => { if ($('#ters').checked && SUBS.every((x) => !$(x).checked)) { $('#ters').checked = false; syncTers(); } }));
  $('#neden').addEventListener('input', () => { $('#nedenCount').textContent = `${$('#neden').value.length}/250`; $('#neden').classList.remove('is-invalid'); });
  $('#iptalTarih').addEventListener('input', () => $('#iptalTarih').classList.remove('is-invalid'));
  $('#kep').addEventListener('input', () => $('#kep').classList.remove('is-invalid'));
  $$('#viewForm input, #viewForm textarea').forEach((el) => el.addEventListener('input', resetConfirm));

  /* ---------- Sekmeler ---------- */
  function showTab(t) {
    $$('.fi-tabs .tab').forEach((b) => { const on = b.dataset.tab === t; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', String(on)); });
    $$('.fi-panel').forEach((p) => (p.hidden = p.dataset.panel !== t));
  }
  $$('.fi-tabs .tab').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
  function renderEnt(rows) {
    $('#entCount').textContent = rows.length;
    $('#entBody').innerHTML = rows.length ? rows.map((e) => `<tr><td>${esc(e.tur)}</td><td>${esc(e.no)}</td><td>${fmtDate(viewing ? viewing.iptal : today())}</td><td title="${esc(e.aciklama)}">${esc(e.aciklama)}</td>
      <td class="num">${e.tutar == null ? '' : money(e.tutar, e.para)}</td><td><span class="irs-state irs-state--done">${esc(e.durum)}</span></td></tr>`).join('')
      : '<tr class="empty"><td colspan="6"><div class="empty-state"><strong>Kayıt yok</strong></div></td></tr>';
  }

  /* ---------- Kaydet (iki adımlı onay: geri alınamaz) ---------- */
  const btnKaydet = $('#btnKaydet');
  function resetConfirm() { if (!btnKaydet.dataset.confirm) return; delete btnKaydet.dataset.confirm; btnKaydet.classList.remove('btn--danger'); btnKaydet.classList.add('btn--primary'); btnKaydet.querySelector('span').textContent = 'İptal Et'; }
  function validate() {
    const req = [['#isyeri', 'İşyeri Kodu'], ['#belge', 'Belge No'], ['#iptalTarih', 'İptal Fatura Tarihi'], ['#neden', 'İşlem Nedeni']];
    const miss = req.filter(([s]) => !$(s).value.trim());
    req.forEach(([s]) => $(s).classList.toggle('is-invalid', !$(s).value.trim()));
    if (miss.length) { $(miss[0][0]).focus(); toast('Zorunlu alanları doldurun: ' + miss.map((m) => m[1]).join(', '), 'error'); return false; }
    if ($$('#viewForm [data-lk].is-invalid').length || !rec) { toast('Listede olmayan değerleri düzeltin', 'error'); return false; }
    const t = $('#iptalTarih').value;
    if (t < rec.tarih) { $('#iptalTarih').classList.add('is-invalid'); toast(`İptal tarihi fatura tarihinden (${fmtDate(rec.tarih)}) önce olamaz`, 'error'); return false; }
    if (t > today()) { $('#iptalTarih').classList.add('is-invalid'); toast('İptal tarihi bugünden sonra olamaz', 'error'); return false; }
    if ($('#neden').value.trim().length < 10) { $('#neden').classList.add('is-invalid'); $('#neden').focus(); toast('İşlem nedenini en az 10 karakterle açıklayın', 'error'); return false; }
    if (kepGerekli(rec) && !$('#kep').value.trim()) {
      showTab('kep'); $('#kep').classList.add('is-invalid'); $('#kep').focus();
      toast('Alıcıya ulaşmış e-Fatura için KEP e-posta içeriği zorunlu', 'error'); return false;
    }
    return true;
  }
  function kaydet(sonraYeni) {
    if (viewing) return;
    if (!validate()) return resetConfirm();
    if (!btnKaydet.dataset.confirm) {
      btnKaydet.dataset.confirm = '1'; btnKaydet.classList.remove('btn--primary'); btnKaydet.classList.add('btn--danger');
      btnKaydet.querySelector('span').textContent = 'Onaylıyorum, iptal et';
      btnKaydet.dataset.next = sonraYeni ? '1' : '';
      return toast(`${rec.no} iptal edilecek; bu işlem geri alınamaz. Onaylamak için tekrar basın.`);
    }
    const r = {
      id: list.reduce((m, x) => Math.max(m, x.id), 0) + 1, iptal: $('#iptalTarih').value, faturaId: rec.id, no: rec.no, tarih: rec.tarih, vade: rec.vade, cari: rec.cari, para: rec.para,
      mal: Math.abs(FT.net(rec)), top: Math.abs(FT.total(rec)), edurum: rec.durum, esekil: eSekil(rec.cari), kaynak: rec.kaynak || 'Elle', isyeri: rec.isyeri, neden: $('#neden').value.trim(),
      ters: $('#ters').checked ? { muh: $('#tersMuh').checked, fin: $('#tersFin').checked, stok: $('#tersStok').checked } : null, kep: $('#kep').value.trim(),
    };
    r.ent = entegrasyonlar(r);
    list.push(r); save(list);
    const fl = FT.load(); const f = fl.find((x) => x.id === rec.id); if (f) { f.durum = 'İptal'; FT.save(fl); }
    const next = btnKaydet.dataset.next === '1' || sonraYeni;
    resetConfirm();
    toast(`${r.no} iptal edildi · ${r.ent.length} entegrasyon kaydı oluştu`, 'success');
    if (next) return go('?yeni');
    history.replaceState(null, '', `?id=${r.id}`);
    openForm(r);
    showTab('ent');
  }
  btnKaydet.addEventListener('click', () => kaydet(false));
  $('#btnKaydetYeni').addEventListener('click', () => { closeMenus(); kaydet(true); });
  $('#btnListe').addEventListener('click', () => go(viewing ? `?sec=${viewing.id}` : ''));

  function openForm(view) {
    viewing = view || null;
    $('#viewForm').hidden = false;
    const ro = !!viewing;
    $$('#viewForm .input:not([readonly][tabindex="-1"]), #viewForm textarea, #viewForm [type=date]').forEach((el) => { el.readOnly = ro; });
    $$('#viewForm [data-lk-btn]').forEach((b) => (b.disabled = ro));
    $('#ters').disabled = ro; $('#ters').closest('.switch').classList.toggle('is-disabled', ro);
    btnKaydet.hidden = ro; $('#btnKaydetYeni').hidden = ro;
    $('#kep').placeholder = ro ? '' : 'KEP adresinize gelen e-postayı buraya yapıştırın';
    $$('#viewForm .is-required').forEach((l) => l.classList.toggle('fi-req-off', ro));
    $('.fi-warn').hidden = ro;
    $('#crumbCur').textContent = ro ? `Fatura İptal · ${viewing.no}` : 'Yeni Fatura İptali';
    document.title = (ro ? `İptal · ${viewing.no}` : 'Yeni Fatura İptali') + ' · girus';
    $('#formTitle').textContent = ro ? `İptal · ${viewing.no}` : 'Yeni Fatura İptali';
    $('#formSub').textContent = ro ? `${fmtDate(viewing.iptal)} tarihinde iptal edildi · ${CARI[viewing.cari] || viewing.cari}` : 'İptal edilecek faturayı seçin, nedenini yazın; gerekiyorsa ters kayıt oluşturun.';
    if (ro) {
      setPicked($('#isyeri'), ISYERI.find((i) => i.v === viewing.isyeri) || { v: viewing.isyeri, n: '' });
      $('#belge').value = viewing.no; rec = null; showInfo(viewing);
      $('#iptalTarih').value = viewing.iptal; $('#neden').value = viewing.neden; $('#kep').value = viewing.kep || '';
      $('#ters').checked = !!viewing.ters;
      $('#tersMuh').checked = !!viewing.ters?.muh; $('#tersFin').checked = !!viewing.ters?.fin; $('#tersStok').checked = !!viewing.ters?.stok;
      renderEnt(viewing.ent || []);
      showTab('ent');
    } else {
      setPicked($('#isyeri'), ISYERI[0]);
      $('#iptalTarih').value = today(); $('#neden').value = ''; $('#kep').value = ''; $('#ters').checked = false;
      renderEnt([]);
      showTab('kep');
      $('#belge').focus();
    }
    $('#nedenCount').textContent = `${$('#neden').value.length}/250`;
    syncTers();
  }

  /* ---------- Yönlendirme ---------- */
  function go(q) { location.search = q; }
  const qs = new URLSearchParams(location.search);
  if (qs.has('yeni')) {
    openForm(null);
    // Fatura listesindeki "İptal et" belgeyi seçili getirir
    const f = qs.get('belge') && FT.load().find((x) => x.no === qs.get('belge'));
    if (f) { setPicked($('#isyeri'), ISYERI.find((i) => i.v === f.isyeri)); const o = optionsOf('belge').find((x) => x.v === f.no); if (o) { setPicked($('#belge'), o); $('#neden').focus(); } else toast(`${f.no} iptal edilemez`, 'error'); }
  }
  else if (qs.get('id')) {
    const v = list.find((x) => x.id === +qs.get('id'));
    if (v) openForm(v); else return location.replace(location.pathname);
  }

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
