/* =========================================================
   girus · Stok kart
   ?yeni · ?id=X&mod=incele · ?id=X (düzelt) · ?kopya=X
   Kart bilgileri, satış ve satınalma kuralları, birim çevrimleri, barkodlar,
   ölçüler ve depo seviyeleri. Kuralların uygulanması: stok-data.js (kural, birimKat).
   ========================================================= */
(() => {
  const O = window.ORTAK, E = window.EBELGE, T = window.TANIM, S = window.STOK, N = window.FINANS, KM = window.KARTMODU, SP = window.SIPARIS, AS = window.ALISSIPARIS;
  const { $, $$, esc, toast, fmt2, fmtDate, money, parseNum, ic } = O, FORM = 'stok-karti.html', LISTE = 'stok-kart.html', num = (v) => { const x = parseNum(String(v || '0')); return Number.isFinite(x) ? x : 0; };
  const qs = new URLSearchParams(location.search), src = T.load('stok').find((r) => r.id === +(qs.get('id') || qs.get('kopya')));
  if (!src && !qs.has('yeni')) { try { sessionStorage.setItem('girus.bildirim', JSON.stringify(['Stok bulunamadı', 'error'])); } catch (e) { /* yoksay */ } location.replace(LISTE); return; }
  let rec = null, mod = 'yeni', resim = '';
  const SAYI = ['maliyet', 'emniyet', 'max', 'satMin', 'satMax', 'satFazla', 'satEksik', 'alMin', 'alMax', 'alFazla', 'alEksik', 'netAg', 'dara', 'en', 'boy', 'yuk'];
  const yaz = (v) => (v === '' || v === undefined || v === null || +v === 0 ? '' : String(v).replace('.', ','));

  const bos = (l, n = 'Seçilmedi') => [{ v: '', n }, ...l], sec = (ops, v) => ops.map((o) => `<option value="${esc(o.v ?? o)}"${String(o.v ?? o) === String(v ?? '') ? ' selected' : ''}>${esc(o.n ?? o)}</option>`).join('');
  const satir = (id, ad, ic1, req) => `<div class="frow"><label class="form__label${req ? ' is-required' : ''}" for="${id}">${ad}</label><div class="form__fields${/(<input|<select)[\s\S]*(<input|<select)/.test(ic1) ? '' : ' form__fields--1'}">${ic1}</div></div>`;
  const met = (id, ad, x = '') => `<input class="input" id="${id}" data-c="${id}" aria-label="${ad}" autocomplete="off" ${x}>`, say = (id, ad, ph = '') => `<input class="input num" id="${id}" data-c="${id}" aria-label="${ad}" inputmode="decimal" autocomplete="off" placeholder="${ph}">`, sel = (id, ops, ad) => `<div class="select"><select id="${id}" data-c="${id}"${ad ? ` aria-label="${ad}"` : ''}>${sec(ops)}</select></div>`;
  const sw = (id, ad) => `<div class="frow frow--switch"><span class="form__label"></span><div class="form__switch"><label class="switch"><input type="checkbox" id="${id}" data-c="${id}"><span class="switch__track" aria-hidden="true"></span><span>${ad}</span></label></div></div>`;
  const kutu = (ad, sol, sag = '', not = '') => `<section class="card"><header class="card__head"><div><h2>${ad}</h2>${not ? `<p class="ck-not">${not}</p>` : ''}</div></header><div class="form-flow"><div class="fi-stack">${sol}</div><div class="fi-stack">${sag}</div></div></section>`;
  const tb = (id, ad, ikon, on) => `<button class="tab${on ? ' is-active' : ''}" type="button" role="tab" id="t-${id}" aria-controls="p-${id}" aria-selected="${!!on}">${ic(ikon, '')}${ad}</button>`;
  const BRM = () => T.ops('birim'), KDV = T.kdvler().map((v) => ({ v: String(v), n: `%${v}` })), HES = N.PLAN.filter((p) => p.aktif !== false && !p.cari && p.kod.length > 3 && !N.PLAN.some((q) => q.kod.startsWith(p.kod + ' '))).map((p) => ({ v: p.kod, n: `${p.kod} ${p.ad}` }));

  /* ---------- Satırlı bölümler ---------- */
  const L = { birimler: [], barkodlar: [] };
  const TAB = {
    birimler: { ad: 'Birim Çevrimleri', not: 'Belgede bu birimler seçilebilir; stok miktarı takip birimine çevrilerek işlenir.', bos: 'Yalnız takip birimi kullanılıyor', kol: [['birim', 'Birim', 0, () => BRM().filter((b) => b.v !== $('#unit').value)], ['miktar', 'İçindeki Takip Birimi Miktarı', 220, 'sayi']] },
    barkodlar: { ad: 'Barkodlar', not: 'İlk satır ana barkoddur. İçindeki miktar, barkod okutulunca eklenecek miktardır.', bos: 'Barkod yok', kol: [['kod', 'Barkod', 0], ['birim', 'Birim', 160, BRM], ['carpan', 'İçindeki Miktar', 150, 'sayi']] },
  };
  const tabKart = (k) => `<section class="card card--table"><header class="card__head"><div><h2>${TAB[k].ad} <span class="rep-count" id="say-${k}"></span></h2><p class="ck-not">${TAB[k].not}</p></div>${k === 'barkodlar' ? `<button class="btn btn--sm" type="button" id="btnBarkod">${ic('hash')}Barkod Üret</button>` : ''}<button class="btn btn--sm" type="button" data-ekle="${k}">${ic('plus')}Satır Ekle</button></header><div class="table-wrap"><table class="lines ck-tab sk-kucuk" id="tab-${k}"></table></div></section>`;
  function ciz(k) {
    const t = TAB[k], inc = mod === 'incele', l = L[k]; $('#say-' + k).textContent = l.length || ''; $('#say-' + k).hidden = !l.length;
    $('#tab-' + k).innerHTML = `<thead><tr>${t.kol.map(([, ad, w]) => `<th${w ? ` style="width:${w}px"` : ''}>${ad}</th>`).join('')}${inc ? '' : '<th style="width:44px"><span class="sr-only">Sil</span></th>'}</tr></thead><tbody>${l.length ? l.map((r, i) => `<tr>${t.kol.map(([f, ad, , tip]) => `<td>${typeof tip === 'function' ? `<div class="select"><select data-t="${k}:${i}:${f}" aria-label="${ad}"${inc ? ' disabled' : ''}>${sec(tip(), r[f])}</select></div>` : `<input class="input${tip ? ' num' : ''}" data-t="${k}:${i}:${f}" value="${esc(tip ? yaz(r[f]) : r[f] || '')}"${tip ? ' inputmode="decimal"' : ''}${inc ? ' readonly' : ''} aria-label="${ad}" autocomplete="off">`}</td>`).join('')}${inc ? '' : `<td class="col-check"><button class="btn btn--icon btn--sm btn--danger-ghost" type="button" data-tsil="${k}:${i}" aria-label="Satırı sil">${ic('trash')}</button></td>`}</tr>`).join('') : `<tr class="empty"><td colspan="${t.kol.length + (inc ? 0 : 1)}"><div class="empty-state sk-bos"><strong>${t.bos}</strong></div></td></tr>`}</tbody>`;
    if (k === 'barkodlar') { const b = (l[0] || {}).kod; $('#barkodOn').innerHTML = b ? `<div class="ka-barkod">${T.barkodSvg(b)}<span>${esc(b)}</span></div>` : ''; }
  }

  $('#page').innerHTML = `
    <div class="page-head"><div class="page-head__title"><span class="page-head__icon">${ic('box', '')}</span><div><h1 id="baslik"></h1><p id="alt"></p></div></div>
      <div class="page-head__actions"><div class="dropdown"><button class="btn btn--icon" type="button" data-dropdown aria-haspopup="menu" aria-expanded="false" aria-label="Diğer işlemler">${ic('more', '')}</button><div class="menu menu--right" role="menu"><button role="menuitem" type="button" data-git="ekstre">${ic('list')}Stok ekstresi</button><button role="menuitem" type="button" data-git="fiyat">${ic('tag')}Fiyat listeleri</button><button role="menuitem" type="button" data-git="barkod">${ic('hash')}Barkod etiketi</button><button role="menuitem" type="button" id="btnPasif">${ic('x')}<span></span></button></div></div></div></div>
    <section class="card sk-akis" id="ozet" aria-label="Stok durumu" hidden></section>
    <div class="tabs" role="tablist" aria-label="Stok kart bölümleri">${tb('kart', 'Kart Bilgileri', 'box', true)}${tb('sat', 'Satış', 'tag')}${tb('al', 'Satınalma', 'cart')}${tb('birim', 'Birim ve Barkod', 'hash')}${tb('olcu', 'Ölçü ve Depo', 'layers')}</div>
    <section class="tab-panel" id="p-kart" role="tabpanel" aria-labelledby="t-kart">
      ${kutu('Temel Bilgiler', `<div id="sablonS">${satir('sablon', 'Kod Şablonu', sel('sablon', bos(T.ops('kodSablon'), 'Kodu elle yaz')))}</div>` + satir('kod', 'Stok Kodu', met('kod', 'Stok kodu', 'maxlength="25"'), 1) + satir('ad', 'Stok Adı', met('ad', 'Stok adı', 'maxlength="100"'), 1).replace('form__fields--1', 'ck-gen') + satir('ad2', 'Stok Adı 2', met('ad2', 'Stok adı 2', 'maxlength="100"')).replace('form__fields--1', 'ck-gen') + satir('unit', 'Stok Takip Birimi', sel('unit', BRM()), 1) + satir('acik', 'Açıklama', met('acik', 'Açıklama', 'maxlength="200"')).replace('form__fields--1', 'ck-gen'),
        `<div class="st-resim"><div id="resimOn"></div><div class="st-resim__is"><label class="btn btn--sm" id="resimSec">${ic('plus')}Resim seç<input type="file" id="resimDos" accept="image/*" hidden></label><button class="btn btn--sm" type="button" id="resimSil">${ic('trash')}Kaldır</button></div></div>`)}
      ${kutu('Sınıflama', satir('kategori', 'Kategori', sel('kategori', bos([...S.KATEGORI]))) + satir('marka', 'Marka / Model', sel('marka', bos(T.ops('marka')), 'Marka') + sel('model', bos([]), 'Model')) + satir('tip', 'Stok Tipi', sel('tip', T.ops('stokTip'))) + satir('tedarik', 'Tedarik Tipi', sel('tedarik', T.ops('tedarik'))),
        satir('uretici', 'Üretici Kodu', met('uretici', 'Üretici kodu')) + satir('orijinal', 'Tedarikçideki Kodu', met('orijinal', 'Tedarikçideki kodu')) + satir('eski', 'Eski Stok Kodu', met('eski', 'Eski stok kodu')) + satir('ent', 'Stok Hesabı', sel('ent', bos(HES, 'Entegrasyondaki gibi'))) + satir('entS', 'Entegrasyon Kodu', sel('entS', bos(T.load('entStok').filter((x) => x.aktif !== false && x.tur === 'Stok').map((x) => ({ v: x.kod, n: `${x.kod} · ${x.ad}` })), 'Standart'))) + satir('gtip', 'GTİP No', met('gtip', 'GTİP no', 'inputmode="numeric" maxlength="16" placeholder="12 hane"')))}
    </section>
    <section class="tab-panel" id="p-sat" role="tabpanel" aria-labelledby="t-sat" hidden>
      ${kutu('Satış Bilgileri', satir('satBirim', 'Satış Birimi', sel('satBirim', [])) + satir('kdv', 'Satış KDV Oranı', sel('kdv', KDV)) + satir('fiyatGrup', 'Fiyat Grubu', sel('fiyatGrup', bos(T.ops('stokFiyatGrup'), 'Yok'))) + satir('vadeGrup', 'Vade / İskonto Grubu', sel('vadeGrup', bos(T.ops('vadeGrup'), 'Yok'))), sw('satYok', 'Satışa kapalı') + sw('iskYok', 'İskonto uygulanmasın'))}
      ${kutu('Satış Siparişi Kuralları', satir('satMin', 'En Az / En Çok Sipariş', say('satMin', 'En az sipariş miktarı', 'Sınır yok') + say('satMax', 'En çok sipariş miktarı', 'Sınır yok')), satir('satFazla', 'Fazla / Eksik Sevk (%)', say('satFazla', 'Fazla sevk yüzdesi', '0') + say('satEksik', 'Eksik sevk yüzdesi', '0')), 'Fazla: siparişten bu oranda çok sevk edilebilir. Eksik: bu oranda az sevk edilince sipariş satırı kapanır. Miktarlar takip birimiyledir.')}
    </section>
    <section class="tab-panel" id="p-al" role="tabpanel" aria-labelledby="t-al" hidden>
      ${kutu('Satınalma Bilgileri', satir('alBirim', 'Satınalma Birimi', sel('alBirim', [])) + satir('kdvAlis', 'Alış KDV Oranı', sel('kdvAlis', bos(KDV, 'Satışla aynı'))) + satir('maliyet', 'Kart Maliyeti (₺)', say('maliyet', 'Kart maliyeti', '0')), sw('alYok', 'Alışa kapalı'))}
      ${kutu('Satınalma Siparişi Kuralları', satir('alMin', 'En Az / En Çok Sipariş', say('alMin', 'En az alış miktarı', 'Sınır yok') + say('alMax', 'En çok alış miktarı', 'Sınır yok')), satir('alFazla', 'Fazla / Eksik Teslimat (%)', say('alFazla', 'Fazla teslimat yüzdesi', '0') + say('alEksik', 'Eksik teslimat yüzdesi', '0')))}
    </section>
    <section class="tab-panel" id="p-birim" role="tabpanel" aria-labelledby="t-birim" hidden>${tabKart('birimler')}${tabKart('barkodlar')}<div id="barkodOn"></div></section>
    <section class="tab-panel" id="p-olcu" role="tabpanel" aria-labelledby="t-olcu" hidden>
      ${kutu('Ölçüler', satir('netAg', 'Net / Dara (gr)', say('netAg', 'Net ağırlık') + say('dara', 'Dara')) + satir('ambalaj', 'Ambalaj', sel('ambalaj', bos(T.ops('ambalaj'), 'Yok'))), `<div class="frow"><label class="form__label" for="en">En × Boy × Yükseklik (cm)</label><div class="form__fields st-uc">${say('en', 'En')}${say('boy', 'Boy')}${say('yuk', 'Yükseklik')}</div></div><p class="ck-not" id="olcuNot"></p>`)}
      ${kutu('Stok Seviyesi', satir('emniyet', 'En Az Stok', say('emniyet', 'En az stok', '0')), satir('max', 'En Çok Stok', say('max', 'En çok stok', 'Sınır yok')), 'Bütün depolar için varsayılan. Depoya özel değerler aşağıdaki listeden açılan ekranda verilir.')}
      <section class="card card--table" id="depoKart"><header class="card__head"><h2>Depolardaki Durum</h2><a class="btn btn--sm" href="isyeri-depo-stok.html">${ic('duzelt')}Depo seviyeleri</a></header><div class="table-wrap"><table class="lines ck-tab" id="depoTab"></table></div></section>
    </section>`;
  const sekme = (b) => $$('[role="tab"]').forEach((x) => { const on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-selected', String(on)); $('#' + x.getAttribute('aria-controls')).hidden = !on; });
  $$('[role="tab"]').forEach((b, i, A) => { b.addEventListener('click', () => sekme(b)); b.addEventListener('keydown', (e) => { const n = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (n) { const y = A[(i + n + A.length) % A.length]; sekme(y); y.focus(); } }); });

  /* ---------- Olaylar ---------- */
  const ALAN = $$('[data-c]').map((e) => e.dataset.c), sablonKod = (k) => { const s = T.load('kodSablon').find((x) => x.kod === k); return s ? `${s.onek}${s.ayrac}${String(+s.son + 1).padStart(+s.hane, '0')}` : ''; };
  const birimSec = (sat, al) => { const l = [$('#unit').value, ...L.birimler.map((x) => x.birim)].filter(Boolean).map((v) => ({ v, n: v })), a = $('#satBirim').value, b = $('#alBirim').value; $('#satBirim').innerHTML = sec(l, sat ?? a); $('#alBirim').innerHTML = sec(l, al ?? b); };
  const modelCiz = (v) => { $('#model').innerHTML = sec(bos(T.load('model').filter((m) => m.aktif !== false && m.marka === $('#marka').value).map((m) => ({ v: m.kod, n: m.ad }))), v); };
  const olcuCiz = () => { const h = (num($('#en').value) * num($('#boy').value) * num($('#yuk').value)) / 1e6, b = num($('#netAg').value) + num($('#dara').value); $('#olcuNot').textContent = [h ? `Hacim ${h.toLocaleString('tr-TR', { maximumFractionDigits: 6 })} m³` : '', b ? `Brüt ${fmt2.format(b)} gr` : ''].filter(Boolean).join(' · '); };
  const resimCiz = () => { $('#resimOn').innerHTML = resim ? `<img src="${esc(resim)}" alt="Stok resmi">` : `<span>${ic('box', '')}Resim yok</span>`; $('#resimSil').hidden = !resim || mod === 'incele'; $('#resimSec').hidden = mod === 'incele'; };
  $('#sablon').addEventListener('change', () => { if ($('#sablon').value) $('#kod').value = sablonKod($('#sablon').value); }); $('#marka').addEventListener('change', () => modelCiz('')); $('#unit').addEventListener('change', () => { L.birimler = L.birimler.filter((x) => x.birim !== $('#unit').value); ciz('birimler'); birimSec(); });
  // Resim tarayıcıda küçültülerek saklanır
  $('#resimDos').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const u = URL.createObjectURL(f), m = new Image(); m.onload = () => { const k = Math.min(1, 320 / Math.max(m.width, m.height)), c = document.createElement('canvas'); c.width = Math.round(m.width * k); c.height = Math.round(m.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(m, 0, 0, c.width, c.height); resim = c.toDataURL('image/jpeg', 0.8); URL.revokeObjectURL(u); resimCiz(); }; m.onerror = () => toast('Resim dosyası açılamadı', 'error'); m.src = u; });
  $('#resimSil').addEventListener('click', () => { resim = ''; resimCiz(); });
  $('#btnBarkod').addEventListener('click', () => { const s = T.load('barkodSablon').find((x) => x.aktif !== false); if (!s) return toast('Önce barkod numara şablonu tanımlayın', 'error'); const v = new Set([...S.KART.flatMap((k) => (k.barkodlar || []).map((x) => x.kod)), ...L.barkodlar.map((x) => x.kod)]); let n = +s.son, b; do { n += 1; b = T.uret(s.onek, n); } while (v.has(b)); const z = L.barkodlar.find((x) => !x.kod); if (z) z.kod = b; else L.barkodlar.push({ kod: b, birim: $('#unit').value, carpan: 1 }); ciz('barkodlar'); });
  $('#page').addEventListener('click', (e) => {
    const y = e.target.closest('[data-ekle]'), s = e.target.closest('[data-tsil]'), g = e.target.closest('[data-git]');
    if (y) { const k = y.dataset.ekle; if (k === 'birimler') { const b = BRM().find((x) => x.v !== $('#unit').value && !L.birimler.some((z) => z.birim === x.v)); if (!b) return toast('Eklenecek başka birim yok', 'error'); L.birimler.push({ birim: b.v, miktar: '' }); birimSec(); } else L.barkodlar.push({ kod: '', birim: $('#unit').value, carpan: 1 }); ciz(k); const f = $(`[data-t^="${k}:${L[k].length - 1}:"]`); if (f) f.focus(); }
    if (s) { const [k, i] = s.dataset.tsil.split(':'); L[k].splice(+i, 1); ciz(k); if (k === 'birimler') birimSec(); }
    if (g && rec) location.href = { ekstre: `stok-ekstresi.html?stok=${encodeURIComponent(rec.kod)}`, fiyat: 'fiyat-listesi.html', barkod: 'barkod-yazdir.html' }[g.dataset.git];
  });
  $('#page').addEventListener('input', (e) => {
    e.target.classList.remove('is-invalid'); if (['en', 'boy', 'yuk', 'netAg', 'dara'].includes(e.target.id)) olcuCiz(); const d = e.target.dataset.t; if (!d) return;
    const [k, i, f] = d.split(':'); L[k][+i][f] = ['miktar', 'carpan'].includes(f) ? num(e.target.value) : e.target.value; if (k === 'birimler' && f === 'birim') birimSec();
    if (k === 'barkodlar' && f === 'birim') { const b = L.birimler.find((x) => x.birim === e.target.value); L.barkodlar[+i].carpan = b ? b.miktar || 1 : 1; ciz(k); }
  });
  $('#btnPasif').addEventListener('click', () => { const on = rec.aktif === false, m = S.mevcut(rec.kod); if (!on && m > 0) return toast(`Depoda ${fmt2.format(m)} ${rec.unit} var; önce stoğu sıfırlayın`, 'error'); T.guncelle('stok', rec.id, { aktif: on }); S.kartTazele(); ac(T.load('stok').find((x) => x.id === rec.id), 'incele'); toast(`${rec.kod} ${on ? 'aktifleştirildi' : 'pasife alındı'}`, 'success'); });

  /* ---------- Kaydet ---------- */
  const hata = (s, m) => { const el = $(s); if (el) { const p = el.closest('.tab-panel'); if (p && p.hidden) sekme($(`[aria-controls="${p.id}"]`)); el.classList.add('is-invalid'); el.focus(); } toast(m, 'error'); return false; };
  function kaydet() {
    const v = Object.fromEntries(ALAN.map((k) => { const e = $('#' + k); return [k, e.type === 'checkbox' ? e.checked : e.value.trim()]; })), hepsi = T.load('stok').filter((r) => !rec || r.id !== rec.id);
    v.kod = v.kod.toLocaleUpperCase('tr-TR'); if (!v.kod) return hata('#kod', 'Stok kodunu girin'); if (hepsi.some((r) => r.kod === v.kod)) return hata('#kod', 'Bu kod başka bir stokta kullanılıyor'); if (!v.ad) return hata('#ad', 'Stok adını girin');
    const ze = T.formKural('Stok Kartı'); if (ze) return hata('#' + ze.el.id, ze.m);
    for (const k of SAYI) { if (v[k] && !/^\d{1,3}(\.\d{3})*(,\d+)?$|^\d+([.,]\d+)?$/.test(v[k])) return hata('#' + k, 'Sıfır ya da büyük bir sayı girin'); v[k] = num(v[k]); }
    if (v.gtip && v.gtip.replace(/\D/g, '').length !== 12) return hata('#gtip', 'GTİP no 12 hane olmalı');
    for (const [a, b, m] of [['emniyet', 'max', 'En çok stok, en az stoktan küçük olamaz'], ['satMin', 'satMax', 'En çok sipariş, en az siparişten küçük olamaz'], ['alMin', 'alMax', 'En çok sipariş, en az siparişten küçük olamaz']]) if (v[b] && v[b] < v[a]) return hata('#' + b, m);
    for (const k of ['satFazla', 'satEksik', 'alFazla', 'alEksik']) if (v[k] > 100) return hata('#' + k, 'Yüzde 100’ü geçemez');
    for (const [i, r] of L.birimler.entries()) { if (!(r.miktar > 0)) return hata(`[data-t="birimler:${i}:miktar"]`, `1 ${r.birim} içinde kaç ${v.unit} olduğunu girin`); if (L.birimler.findIndex((x) => x.birim === r.birim) !== i) return hata(`[data-t="birimler:${i}:birim"]`, `${r.birim} iki kez yazılmış`); }
    const bar = L.barkodlar.filter((x) => x.kod.trim()); for (const r of bar) { const i = L.barkodlar.indexOf(r), s = `[data-t="barkodlar:${i}:kod"]`; r.kod = r.kod.trim(); if (bar.findIndex((x) => x.kod === r.kod) < bar.indexOf(r) || hepsi.some((y) => (y.barkodlar || []).some((z) => z.kod === r.kod))) return hata(s, `${r.kod} barkodu başka satırda ya da kartta var`); if (/^\d{13}$/.test(r.kod) && !T.eanMi(r.kod)) return hata(s, `${r.kod} geçerli bir EAN-13 değil`); if (!(r.carpan > 0)) return hata(`[data-t="barkodlar:${i}:carpan"]`, 'Barkodun içindeki miktarı girin'); }
    const { sablon, ...x } = v; Object.assign(x, { satBirim: v.satBirim === v.unit ? '' : v.satBirim, alBirim: v.alBirim === v.unit ? '' : v.alBirim, birimler: L.birimler.map((r) => ({ ...r })), barkodlar: bar.map((r) => ({ ...r })), resim });
    const yeni = !rec, yazK = (z) => { if (rec) { T.guncelle('stok', rec.id, z); return rec.id; } return T.ekle('stok', { aktif: true, ...z }).id; }, oldu = (i) => { const z = T.load('stok').find((r) => r.id === i); return z && (z.resim || '') === resim; }; let id = yazK(x); if (resim && !oldu(id)) { toast('Resim için tarayıcıda yer kalmadı; kart resimsiz kaydedildi', 'error'); resim = ''; id = yazK({ ...x, resim: '' }); } if (yeni) { if (sablon && v.kod === sablonKod(sablon)) { const s = T.load('kodSablon').find((z) => z.kod === sablon); T.guncelle('kodSablon', s.id, { son: +s.son + 1 }); } }
    const y = T.load('stok').find((r) => r.id === id); S.kartTazele(); history.replaceState(null, '', `?id=${id}`); ac(y, 'duzelt'); toast(`${y.kod} ${yeni ? 'kaydedildi' : 'güncellendi'}`, 'success'); return id;
  }

  /* ---------- Durum ---------- */
  function ozet() {
    const el = $('#ozet'), D = rec ? S.durum().filter((x) => x.code === rec.kod) : []; el.hidden = mod !== 'incele'; $('#depoKart').hidden = !rec;
    if (rec) $('#depoTab').innerHTML = `<thead><tr><th>Depo</th><th class="col-num" style="width:130px">Mevcut</th><th class="col-num" style="width:150px">Siparişe Ayrılan</th><th class="col-num" style="width:130px">Serbest</th><th class="col-num" style="width:110px">En Az</th></tr></thead><tbody>${D.length ? D.map((x) => `<tr><td>${esc((E.DEPOLAR.find((d) => d.v === x.depot) || { n: x.depot }).n)}</td>${[x.miktar, x.alinanSip, x.serbest, x.kart.emniyet].map((n) => `<td class="num${n < 0 ? ' fis-eksi' : ''}">${fmt2.format(+n || 0)}</td>`).join('')}</tr>`).join('') : '<tr class="empty"><td colspan="5"><div class="empty-state sk-bos"><strong>Hareketi yok</strong></div></td></tr>'}</tbody>`;
    if (el.hidden) return;
    const top = (k) => D.reduce((s, x) => s + x[k], 0), m = top('miktar'), sr = top('serbest'), gel = AS.load().filter((r) => r.durum === 'Açık').reduce((s, r) => s + r.lines.filter((l) => l.code === rec.kod).reduce((t, l) => t + AS.kalan(l) * (+l.carpan || 1), 0), 0), f = SP.fiyat({ code: rec.kod, para: 'TRY', tarih: O.today(), miktar: 1 }), k = (ad, d, c = '') => `<div><small>${ad}</small><b class="${c}">${d}</b></div>`, u = esc(rec.unit);
    el.innerHTML = `<div class="ck-oz">${k('Depolarda', `${fmt2.format(m)} ${u}`, m < 0 ? 'fis-eksi' : '')}${k('Serbest', `${fmt2.format(sr)} ${u}`, sr < 0 ? 'fis-eksi' : '')}${k('Beklenen alış', gel ? `${fmt2.format(gel)} ${u}` : 'Yok')}${k('Liste fiyatı', f ? money(f.fiyat) : 'Yok')}${k('Kart maliyeti', rec.maliyet ? money(rec.maliyet) : 'Yok')}${m < +rec.emniyet ? k('Uyarı', 'En az stokun altında', 'fis-eksi') : ''}</div><div class="sk-is"><button class="btn" type="button" data-git="ekstre">${ic('list', '')}<span>Stok Ekstresi</span></button></div>`;
  }

  /* ---------- Kaydı aç ---------- */
  const kullanim = (r) => { const s = (n, m) => (n ? [`${n} ${m}`] : []); return [...s(S.hareketler().filter((h) => h.code === r.kod).length, 'stok hareketi'), ...s([SP, AS, window.SATISTEKLIF, window.ALISTEKLIF].reduce((t, D) => t + (D ? D.load().filter((x) => x.lines.some((l) => l.code === r.kod)).length : 0), 0), 'sipariş ya da teklif'), ...s(T.load('fiyatListe').filter((x) => x.lines.some((l) => l.code === r.kod)).length, 'fiyat listesi')]; };
  function ac(r, m) {
    mod = m; rec = m === 'incele' || m === 'duzelt' ? r : null; const kop = m === 'kopya', inc = m === 'incele', b = { unit: 'Adet', tip: 'TM', tedarik: 'SAT', kdv: '20', ent: '153 01 001', kdvAlis: '', ...(r || {}), ...(kop ? { kod: '', eski: '' } : {}) };
    L.birimler = (b.birimler || []).map((x) => ({ ...x })); L.barkodlar = kop ? [] : (b.barkodlar || []).map((x) => ({ ...x })); resim = kop ? '' : b.resim || '';
    ALAN.forEach((k) => { if (['model', 'satBirim', 'alBirim', 'sablon'].includes(k)) return; const e = $('#' + k); if (e.type === 'checkbox') e.checked = !!b[k]; else { const v = SAYI.includes(k) ? yaz(b[k]) : b[k] ?? ''; if (e.tagName === 'SELECT' && v !== '' && ![...e.options].some((o) => o.value === String(v))) e.insertAdjacentHTML('beforeend', `<option>${esc(v)}</option>`); e.value = v; } });
    $('#sablon').value = ''; $('#sablonS').hidden = !!rec; modelCiz(b.model); birimSec(b.satBirim || b.unit, b.alBirim || b.unit);
    const ku = rec ? kullanim(rec) : [], hr = ku.some((x) => /hareketi|sipariş/.test(x));
    $$('#page [data-c]').forEach((e) => { if (e.type === 'checkbox' || e.tagName === 'SELECT') e.disabled = inc; else e.readOnly = inc; }); $$('[data-ekle], #btnBarkod').forEach((e) => { e.hidden = inc; });
    if (rec && !inc && ku.length) { $('#kod').readOnly = true; $('#kod').title = `Kod kullanıldığı için değişmez: ${ku.join(', ')}`; if (hr) { $('#unit').disabled = true; $('#unit').title = 'Hareketi olan stokun takip birimi değişmez'; } }
    Object.keys(L).forEach(ciz); olcuCiz(); resimCiz();
    const ad = rec ? rec.ad : 'Yeni Stok Kartı'; $('#baslik').textContent = ad; document.title = `${ad} · girus`; $('#crumbCur').textContent = ad;
    $('#alt').textContent = rec ? [rec.kod, rec.kategori, rec.aktif === false && 'Pasif', rec.satYok && 'Satışa kapalı', rec.alYok && 'Alışa kapalı'].filter(Boolean).join(' · ') : kop ? 'Bilgiler kopyalandı; yeni kod verin. Barkod kopyalanmaz.' : 'Kodu elle yazın ya da şablon seçin.';
    $('#btnPasif').hidden = !rec; $('#btnPasif span').textContent = rec && rec.aktif === false ? 'Aktifleştir' : 'Pasife al'; $$('.page-head [data-git]').forEach((e) => { e.hidden = !rec; }); ozet();
    KM.kur({ mod, ad: 'Stok kartı', form: FORM, liste: LISTE, id: rec && rec.id, no: rec ? rec.kod : '', kilit: '', silinmez: ku.length ? `Kullanıldığı için silinemez: ${ku.join(', ')}. Pasife alabilirsiniz.` : '', idler: T.load('stok').filter((x) => x.aktif !== false).map((x) => x.id), kaydet, sil: () => { T.save('stok', T.load('stok').filter((x) => x.id !== rec.id)); S.kartTazele(); },
      imza: () => JSON.stringify([ALAN.map((k) => { const e = $('#' + k); return e.type === 'checkbox' ? e.checked : e.value; }), L, resim.length]) });
  }
  O.shell(); T.zorunluIsaret('Stok Kartı'); T.yetkiUygula('Stok Kartı');
  ac(src || null, qs.has('kopya') ? 'kopya' : !src ? 'yeni' : qs.get('mod') === 'incele' ? 'incele' : 'duzelt');
})();
