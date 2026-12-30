/* =========================================================
   girus · Kart modu
   Bütün belge formları aynı akışı kullanır:
     İncele  → salt okunur; önceki/sonraki kayıt, Kopyala, Sil, Düzelt
     Düzelt  → Kaydet (F6) · Kaydet ve Kapat (F2) · Kaydet ve Yeni (F4) · Vazgeç (Esc)
     Yeni / Kopya → aynı kaydetme düğmeleri; Vazgeç listeye döner
   Kaydedilmemiş değişiklik varken çıkılırsa sorulur.

   KARTMODU.kur({
     mod: 'incele' | 'duzelt' | 'yeni' | 'kopya', ad: 'Fatura', form: 'index.html', liste: 'fatura.html',
     id, no, idler: [varsayılan sıra], kilit: 'düzeltilemiyorsa nedeni', silinmez: 'silinemiyorsa nedeni',
     kaydet: () => kaydın id'si ya da false, sil: () => {}, silMetni, vazgec: () => {},
     ek: { ad, ikon, git }             kilitli kayıtta gösterilecek yol (ör. İptal Et)
     imza: () => 'formun içeriği'      değişiklik algısı; verilmezse alanlardan hesaplanır
   })
   ========================================================= */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ic = (n, k = '') => `<svg class="ic ${k}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const FLAS = 'girus.bildirim', SIRA = (f) => 'girus.sira.' + f;
  const ss = { al: (k) => { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } }, yaz: (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* yoksay */ } }, sil: (k) => { try { sessionStorage.removeItem(k); } catch (e) { /* yoksay */ } } };
  let o = null, ilk = '', cikiyor = false;

  /* ---------- Bildirim ---------- */
  function toast(m, tur = '') { const el = $('#toast'); if (!el) return; el.textContent = m; el.className = 'toast is-visible' + (tur ? ' is-' + tur : ''); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('is-visible'), 2800); }
  // Sayfa değişince kaybolmasın diye bildirim sonraki sayfada gösterilir
  const flas = (m, tur) => ss.yaz(FLAS, [m, tur]);
  document.addEventListener('DOMContentLoaded', () => { const b = ss.al(FLAS); if (b) { ss.sil(FLAS); setTimeout(() => toast(b[0], b[1]), 150); } });

  /* ---------- Onay penceresi ---------- */
  const onay = ({ baslik, metin, evet, hayir = 'Vazgeç', tehlike, form, kontrol }) => new Promise((bitti) => {
    const once = document.activeElement, d = document.createElement('dialog'); d.className = 'km-onay';
    d.setAttribute('aria-labelledby', 'kmOnayB');
    d.innerHTML = `<h2 id="kmOnayB">${esc(baslik)}</h2><p>${esc(metin)}</p>${form ? `<form>${form}</form>` : ''}<div class="km-onay__d"><button class="btn" type="button" data-v="0">${esc(hayir)}</button><button class="btn ${tehlike ? 'btn--danger' : 'btn--primary'}" type="button" data-v="1">${esc(evet)}</button></div>`;
    const kapat = (v) => { d.remove(); if (once && once.isConnected) once.focus({ preventScroll: true }); bitti(v); };
    d.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) b.dataset.v === '1' ? tamam() : kapat(false); });
    // form verildiyse onay, alan değerlerini döndürür
    const tamam = () => { if (!form) return kapat(true); const v = Object.fromEntries(new FormData(d.querySelector('form'))), h = kontrol && kontrol(v); if (h) return toast(h, 'error'); kapat(v); };
    if (form) d.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); tamam(); });
    d.addEventListener('cancel', (e) => { e.preventDefault(); kapat(false); });
    document.body.appendChild(d); d.showModal(); d.querySelector('[data-v="0"]').focus();
  });

  /* ---------- Değişiklik algısı ---------- */
  const alanlar = () => JSON.stringify($$('main input, main select, main textarea').filter((e) => e.type !== 'search' && e.type !== 'file' && !e.closest('[hidden]:not(.tab-panel)')).map((e) => (e.type === 'checkbox' ? e.checked : e.value)));
  const imza = () => (o && o.imza ? o.imza() : alanlar());
  const duzenle = () => o && o.mod !== 'incele';
  const degisti = () => !!duzenle() && !cikiyor && imza() !== ilk;
  function git(u, yerine) { cikiyor = true; yerine ? location.replace(u) : (location.href = u); }
  window.addEventListener('beforeunload', (e) => { if (degisti()) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- İşlemler ---------- */
  const adres = (id, mod) => `${o.form}?id=${id}${mod === 'incele' ? '&mod=incele' : ''}`;
  const listeye = () => git(o.id ? `${o.liste}?sec=${o.id}` : o.liste);
  function kaydet(sonra) {
    const id = o.kaydet(); if (!id) return;
    const m = $('#toast') ? $('#toast').textContent : '';
    if (sonra === 'kapat') { flas(m, 'success'); return git(`${o.liste}?sec=${id}`); }
    if (sonra === 'yeni') { flas(m, 'success'); return git(`${o.form}?yeni`); }
  }
  async function vazgec() {
    if (degisti() && !(await onay({ baslik: 'Değişiklikler kaydedilmedi', metin: 'Kaydetmeden çıkarsanız yaptığınız değişiklikler silinir.', evet: 'Kaydetmeden çık', hayir: 'Düzenlemeye dön', tehlike: true }))) return;
    if (o.vazgec) o.vazgec();
    o.mod === 'duzelt' && o.id ? git(adres(o.id, 'incele'), true) : git(o.liste);
  }
  async function sil() {
    if (!(await onay({ baslik: `${o.no} silinsin mi?`, metin: o.silMetni || 'Bu işlem geri alınamaz.', evet: 'Sil', tehlike: true }))) return;
    o.sil(); flas(`${o.no} silindi`, 'success'); git(o.liste);
  }
  const ISLEM = {
    kaydet: () => kaydet(), kapat: () => kaydet('kapat'), yeniKaydet: () => kaydet('yeni'), vazgec, sil, liste: listeye,
    duzelt: () => git(adres(o.id), true), kopya: () => git(`${o.form}?kopya=${o.id}`), yeni: () => git(`${o.form}?yeni`), ek: () => git(o.ek.git), ek2: () => git(o.ek2.git),
    geri: () => komsu(-1), ileri: () => komsu(1),
  };
  // Önceki/sonraki kayıt listedeki sırayı izler
  function sira() { const l = ss.al(SIRA(o.form)); return Array.isArray(l) && l.includes(o.id) ? l : o.idler || []; }
  function komsu(y) { const l = sira(), i = l.indexOf(o.id) + y; if (i >= 0 && i < l.length) git(adres(l[i], 'incele'), true); }

  /* ---------- Başlık ---------- */
  const dugme = (is, ad, ikon, x = {}) => `<button class="btn${x.cls ? ' ' + x.cls : ''}" type="button" data-km="${is}"${x.kapali ? ' disabled' : ''}${x.ipucu || x.simge ? ` title="${esc(x.ipucu || ad)}"` : ''}${x.simge ? ` aria-label="${esc(ad)}"` : ''}>${ikon ? ic(ikon) : ''}${x.simge ? '' : `<span>${esc(ad)}</span>`}</button>`;
  const satir = (is, ad, ikon, x = {}) => `<button role="menuitem" type="button" data-km="${is}"${x.tehlike ? ' class="is-danger"' : ''}${x.kapali ? ' disabled' : ''}${x.ipucu ? ` title="${esc(x.ipucu)}"` : ''}>${ic(ikon, 'ic--sm')}<span>${esc(ad)}</span>${x.tus ? `<kbd>${x.tus}</kbd>` : ''}</button>`;
  function ciz() {
    const bas = $$('.page-head').find((h) => h.offsetParent) || $('.page-head'), A = $('.page-head__actions', bas);
    $$('.km', A).forEach((x) => x.remove());
    ['#btnDraft', '#btnListe', '#btnCreate', '#btnKaydet', '#btnKaydetYeni', '#btnNewInvoice'].forEach((s) => { const e = $(s); if (e) { e.hidden = true; e.classList.add('km-eski'); } });
    const inc = o.mod === 'incele', l = inc ? sira() : [], i = l.indexOf(o.id);
    // Araç simgeleri olan geniş başlıklarda ikincil düğmeler simgeye iner
    const dar = inc && !!$('.doc-tools', A), oniz = $('#btnPreview', A); if (oniz) { oniz.classList.toggle('btn--icon', dar); oniz.title = 'Önizle'; oniz.setAttribute('aria-label', 'Önizle'); }
    const orta = document.createElement('div'); orta.className = 'km km-grup';
    orta.innerHTML = inc
      ? `${l.length > 1 && i >= 0 ? `<div class="km-gez" role="group" aria-label="Kayıtlar arasında gezin">${dugme('geri', 'Önceki kayıt', 'chevron-left', { simge: true, kapali: i <= 0, cls: 'btn--icon' })}<span>${i + 1} / ${l.length}</span>${dugme('ileri', 'Sonraki kayıt', 'chevron-right', { simge: true, kapali: i >= l.length - 1, cls: 'btn--icon' })}</div>` : ''}
         ${dugme('liste', 'Listeye Dön', 'list', { simge: dar, cls: dar ? 'btn--icon' : '' })}${dugme('kopya', 'Kopyala', 'copy', { simge: dar, cls: dar ? 'btn--icon' : '' })}
         ${o.ek2 ? dugme('ek2', o.ek2.ad, o.ek2.ikon, { simge: dar, cls: dar ? 'btn--icon' : '' }) : ''}${o.kilit && o.ek ? dugme('ek', o.ek.ad, o.ek.ikon) : ''}${dugme('duzelt', 'Düzelt', 'duzelt', { cls: 'btn--primary', kapali: !!o.kilit, ipucu: o.kilit || 'Kaydı düzenlemeye aç' })}`
      : `${dugme('vazgec', 'Vazgeç', 'x', { ipucu: 'Kaydetmeden çık (Esc)' })}<div class="km-kaydet"><button class="btn btn--primary" type="button" data-km="kaydet" title="Kaydet ve bu kayıtta kal (F6)">${ic('save')}<span>Kaydet</span></button><div class="dropdown"><button class="btn btn--primary btn--icon" type="button" data-dropdown aria-haspopup="menu" aria-expanded="false" aria-label="Diğer kaydetme seçenekleri">${ic('chevron-down', 'ic--sm')}</button><div class="menu menu--right" role="menu">${satir('kaydet', 'Kaydet', 'save', { tus: 'F6' })}${satir('kapat', 'Kaydet ve kapat', 'check', { tus: 'F2' })}${satir('yeniKaydet', 'Kaydet ve yeni', 'plus', { tus: 'F4' })}</div></div></div>`;
    A.appendChild(orta);
    // Kayda ait seyrek işlemler "…" menüsünün başında durur
    const M = $('.dropdown:not(.km .dropdown) .menu', A);
    if (M && inc) M.insertAdjacentHTML('afterbegin', `<div class="km km-menu">${satir('yeni', `Yeni ${o.ad.toLocaleLowerCase('tr-TR').replace(/^sm /, 'SM ')}`, 'plus')}${satir('sil', 'Sil', 'trash', { tehlike: true, kapali: !!o.silinmez, ipucu: o.silinmez })}<hr class="menu__sep"></div>`);
    else if (inc) orta.insertAdjacentHTML('afterbegin', dugme('sil', 'Sil', 'trash', { simge: true, cls: 'btn--icon btn--danger-ghost', kapali: !!o.silinmez, ipucu: o.silinmez || 'Sil' }));
    // Mod etiketi ve kilit nedeni
    const h = $('h1', bas), p = $('p', bas); $$('.km-mod', bas).forEach((x) => x.remove());
    h.insertAdjacentHTML('beforeend', `<span class="km-mod km-mod--${o.mod === 'kopya' ? 'yeni' : o.mod}">${{ incele: 'İncele', duzelt: 'Düzelt', yeni: 'Yeni', kopya: 'Kopya' }[o.mod]}</span>`);
    if (p) { const e = $('.km-kilit', p); if (e) e.remove(); if (inc && o.kilit) p.insertAdjacentHTML('beforeend', `<span class="km-kilit"> · ${esc(o.kilit)}</span>`); }
    document.body.classList.toggle('is-view-only', inc);
    if (inc) { kilitle(); setTimeout(() => $$('main input[type="date"], main input[type="time"]').forEach((e) => e.classList.toggle('km-bos', !e.value)), 60); }
  }
  // Salt okunur modda sonradan çizilen satır ve paneller de kapalı kalır
  function kilitle() {
    const uygula = () => $$('main .lines input, main .lines select, #lineDrawer input, #lineDrawer select, #lineDrawer textarea, #lineDrawer .input-group__btn').forEach((e) => { if (e.type === 'search' || e.closest('.col-filter')) return; if (!e.disabled) e.disabled = true; });
    uygula(); if (kilitle.g) return; kilitle.g = new MutationObserver(uygula); [...$$('main .lines tbody'), $('#lineDrawer')].filter(Boolean).forEach((n) => kilitle.g.observe(n, { childList: true, subtree: true }));
  }

  document.addEventListener('click', (e) => { const b = e.target.closest('[data-km]'); if (!b || b.disabled || !o) return; $$('.dropdown.is-open').forEach((d) => d.classList.remove('is-open')); ISLEM[b.dataset.km](); });
  const ustteVar = () => !!$('dialog[open], .ek-ust, .drawer.is-open:not([hidden]), .drawer:not([hidden]).is-visible, .lookup:not([hidden]), .dropdown.is-open, #lkMenu:not([hidden]), .is-fullscreen');
  window.addEventListener('keydown', (e) => {
    if (!o || e.defaultPrevented || $('dialog[open]')) return;
    const t = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' ? 'F6' : e.key;
    if (t === 'Escape') { if (ustteVar()) return; const a = document.activeElement; if (a && a.closest('[data-lk]') && !$('#lkMenu')?.hidden) return; e.preventDefault(); return duzenle() ? vazgec() : listeye(); }
    if (!duzenle() || !{ F2: 1, F4: 1, F6: 1 }[t]) return;
    e.preventDefault(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    ISLEM[{ F6: 'kaydet', F2: 'kapat', F4: 'yeniKaydet' }[t]]();
  }, false);

  window.KARTMODU = {
    kur(x) { o = x; cikiyor = false; ciz(); setTimeout(() => { ilk = imza(); }, x.taslak ? 0 : 60); if (x.taslak) setTimeout(() => { ilk = ''; }, 80); },
    // Listeden açılırken satır sırası hatırlanır
    sirala: (form, idler) => ss.yaz(SIRA(form), idler), onay, degisti,
  };
})();
