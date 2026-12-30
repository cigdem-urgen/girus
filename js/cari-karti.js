/* =========================================================
   girus · Cari kart
   ?yeni · ?id=X&mod=incele · ?id=X (düzelt) · ?kopya=X
   Kart bilgileri, ticari koşullar, iskontolar, sevk adresleri, yetkililer,
   banka hesapları ve e-Belge ayarları tek kartta. Yetkililer "Kontak Tanım",
   banka hesapları "Cari Banka Tanım" kayıtlarıdır; buradan da yönetilir.
   ========================================================= */
(() => {
  const O = window.ORTAK, E = window.EBELGE, T = window.TANIM, N = window.FINANS, KM = window.KARTMODU, SP = window.SIPARIS, AS = window.ALISSIPARIS;
  const { $, $$, esc, toast, fmtDate, money, round2, today, ic } = O, git = (u) => { location.href = u; }, FORM = 'cari-karti.html', LISTE = 'cari-kart.html';
  const qs = new URLSearchParams(location.search), src = T.load('cari').find((r) => r.id === +(qs.get('id') || qs.get('kopya')));
  if (!src && !qs.has('yeni')) { try { sessionStorage.setItem('girus.bildirim', JSON.stringify(['Cari bulunamadı', 'error'])); } catch (e) { /* yoksay */ } location.replace(LISTE); return; }
  let rec = null, mod = 'yeni';

  const bos = (l, n = 'Seçilmedi') => [{ v: '', n }, ...l], sec = (ops, v) => ops.map((o) => `<option value="${esc(o.v ?? o)}"${(o.v ?? o) === v ? ' selected' : ''}>${esc(o.n ?? o)}</option>`).join('');
  const satir = (id, ad, ic1, req) => `<div class="frow"><label class="form__label${req ? ' is-required' : ''}" for="${id}">${ad}</label><div class="form__fields${/(<input|<select)[\s\S]*(<input|<select)/.test(ic1) ? '' : ' form__fields--1'}">${ic1}</div></div>`;
  const met = (id, ad, x = '') => `<input class="input" id="${id}" data-c="${id}" aria-label="${ad}" autocomplete="off" ${x}>`, sel = (id, ops, ad) => `<div class="select"><select id="${id}" data-c="${id}"${ad ? ` aria-label="${ad}"` : ''}>${sec(ops)}</select></div>`;
  const sw = (id, ad) => `<div class="frow frow--switch"><span class="form__label"></span><div class="form__switch"><label class="switch"><input type="checkbox" id="${id}" data-c="${id}"><span class="switch__track" aria-hidden="true"></span><span>${ad}</span></label></div></div>`;
  const kutu = (ad, sol, sag = '') => `<section class="card"><header class="card__head"><h2>${ad}</h2></header><div class="form-flow"><div class="fi-stack">${sol}</div><div class="fi-stack">${sag}</div></div></section>`;
  const tb = (id, ad, ikon, on) => `<button class="tab${on ? ' is-active' : ''}" type="button" role="tab" id="t-${id}" aria-controls="p-${id}" aria-selected="${!!on}">${ic(ikon, '')}${ad}</button>`;

  /* ---------- Satırlı bölümler ---------- */
  const ISK = () => bos(T.load('iskonto').filter((x) => x.aktif !== false && x.sekil !== 'Tutar').map((x) => ({ v: x.kod, n: `${x.ad} (%${String(x.oran).replace('.', ',')})` })), 'Yok');
  const TAB = {
    adres: { ad: 'Sevk Adresleri', not: 'Fatura adresinden farklı teslim yerleri. Varsayılan olan siparişte kendiliğinden gelir.', kol: [['tur', 'Tür', 130, () => T.ops('adresTur')], ['ad', 'Adres Adı', 150], ['adres', 'Adres', 0], ['il', 'İl', 120], ['ilce', 'İlçe', 120], ['posta', 'Posta Kodu', 100], ['vars', 'Varsayılan', 90, 'tek']], zorunlu: 'adres', yeni: () => ({ tur: 'SEV' }) },
    isk: { ad: 'İskontolar', not: 'Bu tarihler arasında cari seçilince belgeye kendiliğinden gelir. İkinci ve üçüncü iskonto kalan tutara uygulanır.', kol: [['yon', 'Alış / Satış', 120, ['Satış', 'Alış']], ['bas', 'Başlangıç', 150, 'tarih'], ['bit', 'Bitiş', 150, 'tarih'], ['k1', 'İskonto 1', 0, ISK], ['k2', 'İskonto 2', 0, ISK], ['k3', 'İskonto 3', 0, ISK]], zorunlu: 'k1', yeni: () => ({ yon: $('#tur').value === 'Tedarikçi' ? 'Alış' : 'Satış', bas: today() }) },
    yet: { ad: 'Yetkililer', not: 'Kontak Tanım ekranındaki kişilerle aynıdır.', kol: [['ad', 'Ad Soyad', 0], ['unvan', 'Unvan', 180, () => bos(T.ops('unvan'))], ['tel', 'Telefon', 170], ['mail', 'E-posta', 0]], zorunlu: 'ad', yeni: () => ({}) },
    banka: { ad: 'Banka Hesapları', not: 'Ödemede kullanılan hesaplar.', kol: [['banka', 'Banka', 0], ['sube', 'Şube', 160], ['iban', 'IBAN', 280], ['para', 'Para', 90, ['TRY', 'USD', 'EUR']], ['varsayilan', 'Varsayılan', 90, 'tek']], zorunlu: 'iban', yeni: () => ({ para: $('#para').value }) },
  };
  const L = { adres: [], isk: [], yet: [], banka: [] };
  const tabKart = (k) => `<section class="card card--table"><header class="card__head"><div><h2>${TAB[k].ad} <span class="rep-count" id="say-${k}"></span></h2><p class="ck-not">${TAB[k].not}</p></div><button class="btn btn--sm" type="button" data-ekle="${k}">${ic('plus')}Satır Ekle</button></header><div class="table-wrap"><table class="lines ck-tab" id="tab-${k}"></table></div></section>`;
  function ciz(k) {
    const t = TAB[k], inc = mod === 'incele', l = L[k]; $('#say-' + k).textContent = l.length || ''; $('#say-' + k).hidden = !l.length;
    $('#tab-' + k).innerHTML = `<thead><tr>${t.kol.map(([, ad, w]) => `<th${w ? ` style="width:${w}px"` : ''}>${ad}</th>`).join('')}${inc ? '' : '<th style="width:44px"><span class="sr-only">Sil</span></th>'}</tr></thead><tbody>${l.length ? l.map((r, i) => `<tr>${t.kol.map(([f, ad, , tip]) => `<td>${tip === 'tek' ? `<input type="radio" class="ek-tik" name="tek-${k}" data-t="${k}:${i}:${f}"${r[f] ? ' checked' : ''} aria-label="${ad}">` : typeof tip === 'function' || Array.isArray(tip) ? `<div class="select"><select data-t="${k}:${i}:${f}" aria-label="${ad}">${sec(typeof tip === 'function' ? tip() : tip, r[f])}</select></div>` : `<input class="input" data-t="${k}:${i}:${f}" value="${esc(r[f] || '')}"${tip === 'tarih' ? ' type="date"' : ''} aria-label="${ad}" autocomplete="off">`}</td>`).join('')}${inc ? '' : `<td class="col-check"><button class="btn btn--icon btn--sm btn--danger-ghost" type="button" data-tsil="${k}:${i}" aria-label="Satırı sil">${ic('trash')}</button></td>`}</tr>`).join('') : `<tr class="empty"><td colspan="${t.kol.length + (inc ? 0 : 1)}"><div class="empty-state sk-bos"><strong>Kayıt yok</strong></div></td></tr>`}</tbody>`;
  }

  /* ---------- Sayfa ---------- */
  $('#page').innerHTML = `
    <div class="page-head"><div class="page-head__title"><span class="page-head__icon">${ic('users', '')}</span><div><h1 id="baslik"></h1><p id="alt"></p></div></div>
      <div class="page-head__actions"><div class="dropdown"><button class="btn btn--icon" type="button" data-dropdown aria-haspopup="menu" aria-expanded="false" aria-label="Diğer işlemler">${ic('more', '')}</button><div class="menu menu--right" role="menu"><button role="menuitem" type="button" data-git="ekstre">${ic('list')}Cari ekstre</button><button role="menuitem" type="button" data-git="aktivite">${ic('calendar')}Aktiviteler</button><button role="menuitem" type="button" id="btnPasif">${ic('x')}<span></span></button></div></div></div></div>
    <section class="card sk-akis" id="ozet" aria-label="Cari durumu" hidden></section>
    <div class="tabs" role="tablist" aria-label="Cari kart bölümleri">${tb('kart', 'Kart Bilgileri', 'users', true)}${tb('ticari', 'Ticari Koşullar', 'coins')}${tb('adres', 'Sevk Adresleri', 'truck')}${tb('kisi', 'Yetkili ve Banka', 'message')}${tb('ebelge', 'e-Belge', 'receipt')}</div>
    <section class="tab-panel" id="p-kart" role="tabpanel" aria-labelledby="t-kart">
      ${kutu('Kimlik', satir('tur', 'Cari Türü', sel('tur', ['Müşteri', 'Tedarikçi']), 1) + satir('kod', 'Cari Kodu', met('kod', 'Cari kodu'), 1) + satir('ad', 'Unvan', met('ad', 'Unvan', 'maxlength="120"'), 1).replace('form__fields--1', 'ck-gen') + satir('grup', 'Cari Grubu', sel('grup', bos(T.ops('cariGrup')))),
        satir('kisi', 'Vergiye Göre', sel('kisi', [{ v: 'T', n: 'Şirket (vergi no)' }, { v: 'G', n: 'Şahıs (TC kimlik no)' }])) + satir('vkn', 'Vergi / TC Kimlik No', met('vkn', 'Vergi / TC kimlik no', 'maxlength="11" inputmode="numeric"')) + `<div id="adSoyadS">${satir('gercekAd', 'Ad / Soyad', met('gercekAd', 'Ad') + met('gercekSoyad', 'Soyad'), 1)}</div>` + satir('vd', 'Vergi Dairesi', met('vd', 'Vergi dairesi', 'list="vdL"') + `<datalist id="vdL">${T.ops('vergiDaire').map((x) => `<option value="${esc(x.n)}">`).join('')}</datalist>`))}
      ${kutu('Fatura Adresi ve İletişim', satir('adres', 'Adres', met('adres', 'Adres', 'maxlength="200"')).replace('form__fields--1', 'ck-gen') + satir('il', 'İl / İlçe', met('il', 'İl') + met('ilce', 'İlçe')) + satir('posta', 'Posta Kodu / Ülke', met('posta', 'Posta kodu', 'inputmode="numeric" maxlength="10"') + met('ulke', 'Ülke')),
        satir('tel', 'Telefon', met('tel', 'Telefon', 'type="tel"')) + satir('mail', 'E-posta', met('mail', 'E-posta', 'type="email"')) + satir('web', 'Web Sitesi', met('web', 'Web sitesi')) + satir('acik', 'Açıklama', met('acik', 'Açıklama', 'maxlength="120"')))}
    </section>
    <section class="tab-panel" id="p-ticari" role="tabpanel" aria-labelledby="t-ticari" hidden>
      ${kutu('Çalışma Koşulları', satir('para', 'Para Birimi', sel('para', ['TRY', 'USD', 'EUR'])) + satir('odeme', 'Ödeme Planı', sel('odeme', bos(T.ops('odemePlan')))) + satir('temsilci', 'Temsilci', sel('temsilci', bos(T.ops('temsilci')))) + satir('fiyatG', 'Cari Fiyat Grubu', sel('fiyatG', bos(T.ops('cariFiyatGrup'), 'Genel fiyat listesi'))),
        satir('riskGrup', 'Risk Grubu', sel('riskGrup', bos(T.ops('riskGrup')))) + satir('muh', 'Muhasebe Hesabı', met('muh', 'Muhasebe hesabı', 'placeholder="Boşsa cari kodu kullanılır"')) + satir('eslTip', 'Fatura–Ödeme Eşleme', sel('eslTip', [{ v: 'belge', n: 'Belgenin kendi parasıyla' }, { v: 'TL', n: 'TL karşılığıyla' }])) + sw('degerle', 'Kur değerlemesine girsin') + sw('kara', 'Kara listede (yeni belge kesilirken uyarır)'))}
      ${tabKart('isk')}
    </section>
    <section class="tab-panel" id="p-adres" role="tabpanel" aria-labelledby="t-adres" hidden>${tabKart('adres')}</section>
    <section class="tab-panel" id="p-kisi" role="tabpanel" aria-labelledby="t-kisi" hidden>${tabKart('yet')}${tabKart('banka')}</section>
    <section class="tab-panel" id="p-ebelge" role="tabpanel" aria-labelledby="t-ebelge" hidden>
      ${kutu('e-Belge Gönderimi', satir('mailYol', 'Müşteriye Teslim', sel('mailYol', [{ v: 'mail', n: 'E-posta ile' }, { v: 'kagit', n: 'Kâğıt çıktı' }])) + satir('dosyaTip', 'Eklenecek Dosya', sel('dosyaTip', [{ v: 'pdf', n: 'PDF' }, { v: 'xml', n: 'XML' }, { v: 'pdfxml', n: 'PDF ve XML' }])) + satir('senaryo', 'Fatura Senaryosu', sel('senaryo', ['Ticari Fatura', 'Temel Fatura'])),
        `<dl class="ck-muk" id="muk"></dl>`)}
      ${kutu('Cari Numaraları', satir('noMus', 'Müşteri No', met('noMus', 'Müşteri no')) + satir('noBayi', 'Bayi No', met('noBayi', 'Bayi no')), satir('noUre', 'Üretici No', met('noUre', 'Üretici no')) + satir('noSic', 'Ticaret Sicil / Mersis No', met('noSic', 'Ticaret sicil no')))}
    </section>`;
  const sekme = (b) => $$('[role="tab"]').forEach((x) => { const on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-selected', String(on)); $('#' + x.getAttribute('aria-controls')).hidden = !on; });
  $$('[role="tab"]').forEach((b, i, S) => { b.addEventListener('click', () => sekme(b)); b.addEventListener('keydown', (e) => { const n = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (n) { const y = S[(i + n + S.length) % S.length]; sekme(y); y.focus(); } }); });

  /* ---------- Olaylar ---------- */
  const sonrakiKod = (tur) => { const bas0 = tur === 'Tedarikçi' ? '320' : '120', ek = T.load('entKart').find((x) => x.aktif !== false && x.tur === 'Cari' && x.hesap.startsWith(bas0)), on = `${ek ? ek.hesap : bas0 + ' 1'} `, m = T.load('cari').filter((c) => c.kod.startsWith(on)).reduce((x, c) => Math.max(x, +c.kod.slice(on.length) || 0), 0); return on + String(m + 1).padStart(3, '0'); };
  const kisiCiz = () => { $('#adSoyadS').hidden = $('#kisi').value !== 'G'; };
  $('#tur').addEventListener('change', () => { if (!rec && /^(120|320)( \d+)+$/.test($('#kod').value.trim())) $('#kod').value = sonrakiKod($('#tur').value); }); $('#kisi').addEventListener('change', kisiCiz);
  $('#page').addEventListener('click', (e) => {
    const y = e.target.closest('[data-ekle]'), s = e.target.closest('[data-tsil]'), g = e.target.closest('[data-git]');
    if (y) { const k = y.dataset.ekle, r = TAB[k].yeni(); if (!L[k].length) r[TAB[k].kol.find((c) => c[3] === 'tek')?.[0]] = true; delete r.undefined; L[k].push(r); ciz(k); $(`[data-t="${k}:${L[k].length - 1}:${TAB[k].kol[k === 'isk' ? 3 : 1][0]}"]`)?.focus(); }
    if (s) { const [k, i] = s.dataset.tsil.split(':'); L[k].splice(+i, 1); ciz(k); }
    if (g && rec) git({ ekstre: `cari-ekstre.html?cari=${encodeURIComponent(rec.kod)}`, aktivite: 'aktivite.html', tah: `finans-fis.html?yeni=${rec.tur === 'Tedarikçi' ? 'odeme' : 'tahsilat'}&cari=${encodeURIComponent(rec.kod)}`, sip: `${rec.tur === 'Tedarikçi' ? 'alis' : 'satis'}-siparis-karti.html?yeni&cari=${encodeURIComponent(rec.kod)}`, risk: 'risk-limit.html' }[g.dataset.git]);
  });
  $('#page').addEventListener('input', (e) => { e.target.classList.remove('is-invalid'); const d = e.target.dataset.t; if (!d) return; const [k, i, f] = d.split(':'); if (e.target.type === 'radio') L[k].forEach((r, j) => { r[f] = j === +i; }); else L[k][+i][f] = e.target.value; });
  $('#btnPasif').addEventListener('click', () => { const on = rec.aktif === false; T.guncelle('cari', rec.id, { aktif: on }); N.cariEsitle(); ac(T.load('cari').find((x) => x.id === rec.id), 'incele'); toast(`${rec.ad} ${on ? 'aktifleştirildi' : 'pasife alındı'}`, 'success'); });

  /* ---------- Kaydet ---------- */
  const hata = (s, m) => { const el = $(s); if (el) { const p = el.closest('.tab-panel'); if (p && p.hidden) sekme($(`[aria-controls="${p.id}"]`)); el.classList.add('is-invalid'); el.focus(); } toast(m, 'error'); return false; };
  const ALAN = $$('[data-c]').map((e) => e.dataset.c), telK = (t) => !t || t.replace(/\D/g, '').length >= 10, mailK = (m) => !m || /^\S+@\S+\.\S+$/.test(m);
  function kaydet() {
    const v = Object.fromEntries(ALAN.map((k) => { const e = $('#' + k); return [k, e.type === 'checkbox' ? e.checked : e.value.trim()]; })), hepsi = T.load('cari'), bas = (n) => (rec ? hepsi.filter((c) => c.id !== rec.id) : hepsi).some(n);
    if (!v.ad) return hata('#ad', 'Unvanı girin'); if (!/^\d{3}( \d+)+$/.test(v.kod)) return hata('#kod', 'Cari kodu örneği: 120 1 014'); if ((v.tur === 'Tedarikçi') !== v.kod.startsWith('320')) return hata('#kod', `${v.tur} kodu ${v.tur === 'Tedarikçi' ? '320' : '120'} ile başlar`); if (bas((c) => c.kod === v.kod)) return hata('#kod', 'Bu kod başka bir caride kullanılıyor');
    const ze = T.formKural('Cari Kart'); if (ze) return hata('#' + ze.el.id, ze.m);
    const h = v.kisi === 'G' ? 11 : 10; if (v.vkn && !new RegExp(`^\\d{${h}}$`).test(v.vkn)) return hata('#vkn', `${h === 11 ? 'TC kimlik no 11' : 'Vergi no 10'} hane olmalı`);
    if (v.vkn && T.param(h === 11 ? 'cari.tckn' : 'cari.vkn') === 'Engelle' && bas((c) => c.vkn === v.vkn)) return hata('#vkn', 'Bu numara başka bir caride kayıtlı'); if (v.kisi === 'G' && (!v.gercekAd || !v.gercekSoyad)) return hata(v.gercekAd ? '#gercekSoyad' : '#gercekAd', 'Şahıslarda ad ve soyad zorunlu');
    if (!telK(v.tel)) return hata('#tel', 'Telefon en az 10 haneli olmalı'); if (!mailK(v.mail)) return hata('#mail', 'Geçerli bir e-posta girin'); if (v.mailYol === 'mail' && L.yet.length === 0 && !v.mail && (E.CK[v.kod] || {}).ef === false && v.ulke === 'Türkiye' && v.vkn && !rec) toast('E-posta girilmedi; e-arşiv fatura gönderilemez');
    for (const k of Object.keys(L)) { L[k] = L[k].filter((r) => TAB[k].kol.some(([f]) => typeof r[f] === 'string' && r[f].trim() && !['tur', 'yon', 'para', 'bas'].includes(f))); const i = L[k].findIndex((r) => !String(r[TAB[k].zorunlu] || '').trim()); if (i >= 0) { ciz(k); return hata(`[data-t="${k}:${i}:${TAB[k].zorunlu}"]`, `${TAB[k].ad}, ${i + 1}. satır: ${TAB[k].kol.find((c) => c[0] === TAB[k].zorunlu)[1]} girin`); } }
    const ib = L.banka.findIndex((r) => !/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(r.iban.replace(/\s/g, '').toUpperCase())); if (ib >= 0) return hata(`[data-t="banka:${ib}:iban"]`, 'IBAN ülke koduyla başlar (TR…)');
    const it = L.isk.findIndex((r) => r.bas && r.bit && r.bit < r.bas); if (it >= 0) return hata(`[data-t="isk:${it}:bit"]`, 'Bitiş, başlangıçtan önce olamaz');
    const yk = L.yet.findIndex((r) => !telK(r.tel) || !mailK(r.mail)); if (yk >= 0) return hata(`[data-t="yet:${yk}:${telK(L.yet[yk].tel) ? 'mail' : 'tel'}"]`, 'Yetkilinin telefon ya da e-postasını düzeltin');
    ['adres', 'isk', 'yet', 'banka'].forEach(ciz);
    const { fiyatG, ...x } = v; Object.assign(x, { muh: v.muh || v.kod, sevkAdres: L.adres.map((r) => ({ ...r })), iskonto: L.isk.map((r) => ({ ...r })), yetkili: (L.yet[0] || {}).ad || '' });
    let id; if (rec) { T.guncelle('cari', rec.id, x); id = rec.id; } else id = T.ekle('cari', { aktif: true, ...x }).id;
    // Ortak tanımlar: kontaklar, banka hesapları, fiyat grubu
    const esit = (d, l) => T.save(d, [...T.load(d).filter((r) => r.cari !== v.kod), ...l]), no = (d) => T.load(d).reduce((m, r) => Math.max(m, r.id), 0);
    let a = no('kontak'); esit('kontak', L.yet.map((r) => ({ aktif: true, grup: v.tur === 'Tedarikçi' ? 'TED' : 'MUS', ...r, cari: v.kod, id: r.id || ++a }))); let b = no('cariBanka'); esit('cariBanka', L.banka.map((r) => ({ aktif: true, ...r, cari: v.kod, id: r.id || ++b })));
    T.save('cariFiyatGrup', T.load('cariFiyatGrup').map((g) => { const c = (g.cariler || []).filter((y) => y.cari !== v.kod); return { ...g, cariler: g.kod === fiyatG ? [...c, { cari: v.kod }] : c }; }));
    N.cariEsitle(); N.sifirla(); if (E.CK[v.kod]) E.cariYaz(v.kod, { vkn: v.vkn, mail: v.mail, tem: v.temsilci, il: v.il });
    const y = T.load('cari').find((r) => r.id === id), yeni = !rec; history.replaceState(null, '', `?id=${id}`); ac(y, 'duzelt'); toast(`${y.kod} ${yeni ? 'kaydedildi' : 'güncellendi'}`, 'success'); return id;
  }

  /* ---------- Durum şeridi ---------- */
  function ozet() {
    const el = $('#ozet'); el.hidden = mod !== 'incele'; if (el.hidden) return;
    const b = Object.entries(N.cariBakiye(rec.kod)).filter(([, x]) => x.d), ys = N.yaslandir(rec.kod), ted = rec.tur === 'Tedarikçi', gec = round2((ted ? ys.acikA : ys.acikB).filter((h) => h.vade < today()).reduce((t, h) => t + h.k, 0)), r = N.riskDurum(rec.kod), D = ted ? AS : SP, sip = D.load().filter((x) => x.cari === rec.kod && x.durum === 'Açık'), k = (ad, d, x = '') => `<div><small>${ad}</small><b class="${x}">${d}</b></div>`;
    el.innerHTML = `<div class="ck-oz">${k('Bakiye', b.length ? b.map(([p, x]) => `${money(Math.abs(x.d), p)} ${x.d > 0 ? 'borçlu' : 'alacaklı'}`).join('<br>') : 'Yok')}${k(ted ? 'Geciken ödememiz' : 'Vadesi geçen', gec ? money(gec) : 'Yok', gec ? 'fis-eksi' : '')}${k('Açık sipariş', sip.length ? `${sip.length} adet` : 'Yok')}${ted ? '' : k('Risk / limit', r.limit ? `${money(r.top)} / ${money(r.limit.top)}` : 'Limit tanımsız', r.asan.length ? 'fis-eksi' : '')}${ted || !r.asan.length ? '' : k('Aşılan limit', r.asan.map((x) => x[0]).join(', '), 'fis-eksi')}</div>
      <div class="sk-is">${ted || r.limit ? '' : `<button class="btn" type="button" data-git="risk">${ic('alert', '')}<span>Limit tanımla</span></button>`}<button class="btn" type="button" data-git="ekstre">${ic('list', '')}<span>Ekstre</span></button><button class="btn" type="button" data-git="sip">${ic('cart', '')}<span>Yeni Sipariş</span></button><button class="btn btn--koyu" type="button" data-git="tah">${ic('coins', '')}<span>${ted ? 'Ödeme Yap' : 'Tahsilat Gir'}</span></button></div>`;
  }

  /* ---------- Kaydı aç ---------- */
  const kullanim = (r) => { const s = (n, m) => (n ? [`${n} ${m}`] : []), say = (D) => (D ? D.load().filter((x) => x.cari === r.kod).length : 0); return [...s(say(window.FATURA), 'fatura'), ...s(say(window.IRSALIYE), 'irsaliye'), ...s([SP, AS, window.SATISTEKLIF, window.ALISTEKLIF].reduce((t, D) => t + say(D), 0), 'sipariş ya da teklif'), ...s(N.fisler().filter((x) => x.lines.some((l) => l.hesap === r.kod)).length, 'finans fişi')]; };
  function ac(r, m) {
    mod = m; rec = m === 'incele' || m === 'duzelt' ? r : null; const b = r || { tur: 'Müşteri', ulke: 'Türkiye', para: 'TRY', odeme: 'V30' }, kop = m === 'kopya', inc = m === 'incele', grp = T.load('cariFiyatGrup').find((g) => (g.cariler || []).some((c) => c.cari === b.kod));
    const V = { kisi: b.vkn && b.vkn.length === 11 ? 'G' : 'T', mailYol: 'mail', dosyaTip: 'pdf', senaryo: 'Ticari Fatura', degerle: true, ...b, fiyatG: grp ? grp.kod : '', ...(kop || !r ? { kod: sonrakiKod(b.tur) } : {}), ...(kop ? { vkn: '', ad: '' } : {}), muh: b.muh && b.muh !== b.kod && !kop ? b.muh : '' };
    ALAN.forEach((k) => { const e = $('#' + k); if (e.type === 'checkbox') e.checked = !!V[k]; else { e.value = V[k] ?? ''; if (e.tagName === 'SELECT' && e.selectedIndex < 0) e.selectedIndex = 0; } });
    L.adres = (b.sevkAdres || []).map((x) => ({ ...x })); L.isk = (b.iskonto || []).map((x) => ({ ...x })); L.yet = kop || !r ? [] : T.load('kontak').filter((x) => x.cari === b.kod).map((x) => ({ ...x })); L.banka = kop || !r ? [] : T.load('cariBanka').filter((x) => x.cari === b.kod).map((x) => ({ ...x }));
    const ku = rec ? kullanim(rec) : [];
    $$('#page [data-c]').forEach((e) => { if (e.type === 'checkbox' || e.tagName === 'SELECT') e.disabled = inc; else e.readOnly = inc; }); $$('[data-ekle]').forEach((e) => { e.hidden = inc; });
    if (rec && !inc && ku.length) { $('#kod').readOnly = true; $('#kod').title = `Kod kullanıldığı için değişmez: ${ku.join(', ')}`; $('#tur').disabled = true; }
    Object.keys(L).forEach(ciz); kisiCiz(); $$('#p-ticari input[type=radio], .ck-tab input[type=radio]').forEach((e) => { e.disabled = inc; });
    const c = E.CK[b.kod] || {}, ev = (x, t) => (x ? `Evet${t ? ` · ${fmtDate(t)}` : ''}` : 'Hayır'); $('#muk').innerHTML = `<div><dt>e-Fatura mükellefi</dt><dd>${r && !kop ? ev(c.ef, c.tarih) : '–'}</dd></div><div><dt>e-İrsaliye mükellefi</dt><dd>${r && !kop ? ev(c.ei) : '–'}</dd></div><p>e-Mükellef Güncelleme ekranından otomatik gelir.</p>`;
    $('#baslik').textContent = rec ? rec.ad : 'Yeni Cari Kart'; document.title = `${rec ? rec.ad : 'Yeni Cari Kart'} · girus`; $('#crumbCur').textContent = rec ? rec.ad : 'Yeni Cari Kart';
    $('#alt').textContent = rec ? `${rec.kod} · ${rec.tur}${rec.aktif === false ? ' · Pasif' : ''}${rec.kara ? ' · Kara listede' : ''}` : kop ? 'Koşullar kopyalandı; unvan ve vergi numarasını girin.' : 'Kod kendiliğinden verilir. Kaydedince bütün belgelerde seçilebilir.';
    $('#btnPasif').hidden = !rec; $('#btnPasif span').textContent = rec && rec.aktif === false ? 'Aktifleştir' : 'Pasife al'; $$('.page-head [data-git]').forEach((e) => { e.hidden = !rec; });
    ozet();
    KM.kur({ mod, ad: 'Cari kart', form: FORM, liste: LISTE, id: rec && rec.id, no: rec ? rec.ad : '', kilit: '', silinmez: ku.length ? `Kullanıldığı için silinemez: ${ku.join(', ')}. Pasife alabilirsiniz.` : '', idler: T.load('cari').filter((x) => x.aktif !== false).map((x) => x.id), kaydet,
      sil: () => { T.save('cari', T.load('cari').filter((x) => x.id !== rec.id)); ['kontak', 'cariBanka'].forEach((d) => T.save(d, T.load(d).filter((x) => x.cari !== rec.kod))); N.cariEsitle(); N.sifirla(); }, imza: () => JSON.stringify([ALAN.map((k) => { const e = $('#' + k); return e.type === 'checkbox' ? e.checked : e.value; }), L]) });
  }
  O.shell(); T.zorunluIsaret('Cari Kart'); T.yetkiUygula('Cari Kart');
  ac(src || null, qs.has('kopya') ? 'kopya' : !src ? 'yeni' : qs.get('mod') === 'incele' ? 'incele' : 'duzelt');
})();
