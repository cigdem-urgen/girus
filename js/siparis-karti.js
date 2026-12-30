/* =========================================================
   girus · Sipariş ve teklif kartı (satış ve satınalma)
   ?yeni · ?id=X&mod=incele · ?id=X (düzelt) · ?id=X&rev=1 (revize) · ?kopya=X
   Hangi belge olduğu <body data-kart="siparis|teklif" data-yon="alis"> ile gelir; data-yon yoksa satıştır.
   Zincir: teklif → sipariş → irsaliye → fatura. Tutar hesabı: js/siparis-data.js hesap().
   ========================================================= */
(() => {
  const O = window.ORTAK, E = window.EBELGE, S = window.STOK, T = window.TANIM, N = window.FINANS, I = window.IRSALIYE, F = window.FATURA, SP = window.SIPARIS, AL = document.body.dataset.yon === 'alis', SX = AL ? window.ALISSIPARIS : SP, ST = AL ? window.ALISTEKLIF : window.SATISTEKLIF, TL = window.TALEP, KM = window.KARTMODU;
  const { $, $$, esc, toast, fmt2, fmtDate, money, round2, parseNum, today, ic } = O;
  const TK = document.body.dataset.kart === 'teklif', D = TK ? ST : SX, AD = TK ? 'Teklif' : 'Sipariş', YN = AL ? 'alis' : 'satis', LISTE = `${YN}-${TK ? 'teklif' : 'siparis'}.html`, FORM = `${YN}-${TK ? 'teklif' : 'siparis'}-karti.html`;
  const CR = AL ? 'Tedarikçi' : 'Müşteri', YON = AL ? 'Alış' : 'Satış', ADU = `${AL ? 'Satınalma' : 'Satış'} ${TK ? 'Teklifi' : 'Siparişi'}`, SV = AL ? 'teslim alındı' : 'sevk edildi';
  const KUR = (N && N.KUR) || { TRY: 1, EUR: 38.6215, USD: 35.184 }, fmt6 = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 6, maximumFractionDigits: 6 }), fmtF = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 6 });
  const num = (v) => (typeof v === 'number' ? v : parseNum(v ?? '') || 0), adet = (n) => fmt2.format(n || 0).replace(/,00$/, ''), git = (u) => { location.href = u; };
  const qs = new URLSearchParams(location.search), src = D.load().find((r) => r.id === +(qs.get('id') || qs.get('kopya')));
  const HZ = (c) => T.load('hizmet').find((h) => h.kod === c), stokMu = (c) => S.KART.some((k) => k.v === c), kart = (c) => { const k = S.KART.find((x) => x.v === c), h = !k && HZ(c); return k ? { n: k.n, unit: k.unit } : h ? { n: h.ad, unit: h.birim } : { n: c, unit: 'Adet' }; };
  const gunEkle = (iso, g) => { const t = new Date(iso + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + g); return t.toISOString().slice(0, 10); }, gunFark = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
  const bos = (l, ad = 'Seçilmedi') => [{ v: '', n: ad }, ...l], sec = (ops, v) => ops.map((o) => `<option value="${esc(o.v)}"${o.v === v ? ' selected' : ''}>${esc(o.n)}</option>`).join('');
  const RENK = { 'Kısmi teslim': 'amber', 'Teslim alındı': 'green', 'Fiyat bekliyor': 'amber', Onaylandı: 'blue', Açık: 'blue', 'Kısmi sevk': 'amber', 'Sevk edildi': 'green', Kapalı: 'gray', 'Siparişe dönüştü': 'green', Reddedildi: 'red', 'Süresi doldu': 'red' }, rozet = (a) => `<span class="rep-badge rep-badge--${RENK[a] || 'gray'}">${esc(a)}</span>`;
  const durum = (r) => (TK ? (r.durum === 'Açık' && r.gecer && r.gecer < today() ? 'Süresi doldu' : AL && r.durum === 'Açık' && r.lines.some((l) => !l.price) ? 'Fiyat bekliyor' : r.durum) : SX.etiket(r, AL));
  const kilit = (r) => (TK ? { 'Siparişe dönüştü': 'Siparişe dönüştü, düzenlenemez', Kapalı: 'Teklif kapalı', Reddedildi: 'Teklif kapalı' }[r.durum] || '' : durum(r) === 'Kapalı' ? 'Sipariş kapalı' : r.durum !== 'Açık' ? `Tamamı ${SV}, düzenlenemez` : '');
  let rec = null, lines = [], mod = 'yeni', iskler = [''], cariIsk = false, adrOto = false;

  if (!src && !qs.has('yeni')) { if (qs.has('id') || qs.has('kopya')) { try { sessionStorage.setItem('girus.bildirim', JSON.stringify([`${AD} bulunamadı`, 'error'])); } catch (e) { /* yoksay */ } } location.replace(LISTE); return; }

  /* ---------- Form ---------- */
  const satir = (id, ad, ic1, { req, cls = '' } = {}) => `<div class="frow${cls}"><label class="form__label${req ? ' is-required' : ''}" for="${id}">${ad}</label>${ic1}</div>`;
  const alan = (h, k = '') => `<div class="form__fields${k}">${h}</div>`, sel = (id, ops, ad) => `<div class="select"><select id="${id}"${ad ? ` aria-label="${ad}"` : ''}>${sec(ops)}</select></div>`;
  const lkA = (id, ad, req) => `<div class="input-group lk"><input class="input${req ? ' req' : ''}" id="${id}" data-lk="${id}" autocomplete="off" aria-label="${ad}"><button type="button" class="input-group__btn" data-lk-btn aria-label="${ad} listesini aç">${ic('more')}</button></div><input class="input" data-lk-name="${id}" readonly tabindex="-1" aria-label="${ad} adı">`;
  const tar = (id, ad) => `<input class="input" type="date" id="${id}" aria-label="${ad}">`, met = (id, ad, x = '') => `<input class="input" id="${id}" aria-label="${ad}" autocomplete="off" ${x}>`;
  const adresA = (id, ad) => `<div class="form__fields adres" data-adres>${[1, 2, 3].map((n) => `<div class="adres__s"${n > 1 ? ' hidden' : ''}><input class="input" id="${id}${n}" autocomplete="off" aria-label="${ad} ${n}. satır">${n === 1 ? `<button class="btn btn--icon btn--sm adres__ekle" type="button" title="Adres satırı ekle" aria-label="Adres satırı ekle">${ic('plus')}</button>` : `<button class="btn btn--icon btn--sm adres__sil" type="button" title="Satırı kaldır" aria-label="${ad} ${n}. satırı kaldır">${ic('x')}</button>`}</div>`).join('')}</div>`;
  const tb = (id, ad, ikon, on) => `<button class="tab${on ? ' is-active' : ''}" type="button" role="tab" id="t-${id}" aria-controls="p-${id}" aria-selected="${!!on}">${ic(ikon, '')}${ad}</button>`;

  $('#page').innerHTML = `
    <div class="page-head"><div class="page-head__title"><span class="page-head__icon">${ic(TK ? 'file' : 'cart', '')}</span><div><h1 id="baslik"></h1><p id="alt"></p></div></div>
      <div class="page-head__actions"><div class="dropdown"><button class="btn btn--icon" type="button" data-dropdown aria-haspopup="menu" aria-expanded="false" aria-label="Diğer işlemler">${ic('more', '')}</button><div class="menu menu--right" role="menu"><button role="menuitem" type="button" id="btnYazdir">${ic('file')}Yazdır</button></div></div></div></div>
    <section class="card sk-akis" id="akis" aria-label="Belge akışı" hidden></section>
    <div class="tabs" role="tablist" aria-label="${AD} bölümleri">${tb('genel', `${AD} Bilgileri`, TK ? 'file' : 'cart', true)}${tb('teslim', 'Teslimat ve Adres', 'truck')}${tb('not', 'Not ve Banka', 'message')}${tb('bag', 'Bağlı Belgeler', 'layers')}</div>
    <section class="tab-panel" id="p-genel" role="tabpanel" aria-labelledby="t-genel">
      <section class="card"><header class="card__head"><h2>Belge ve ${CR}</h2></header><div class="form-flow">
        <div class="fi-stack">
          ${satir('cari', CR, alan(lkA('cari', CR, 1)), { req: 1 })}
          ${satir('hareket', `${AD} Türü`, alan(sel('hareket', Object.entries(D.HAREKET).map(([v, n]) => ({ v, n }))), ' form__fields--1'))}
          ${satir('tarih', 'Belge Tarihi / No', alan(tar('tarih', 'Belge tarihi') + met('no', 'Belge no', 'readonly tabindex="-1" placeholder="Kayıtta verilir"')), { req: 1 })}
          ${satir('para', 'Para Birimi / Kur', alan(sel('para', ['TRY', 'USD', 'EUR'].map((v) => ({ v, n: v }))) + met('kur', 'Kur', 'inputmode="decimal"')))}
          ${satir('kurSec', 'Faturada Kullanılacak Kur', alan(sel('kurSec', [{ v: 'sevk', n: AL ? 'Teslim tarihindeki kur' : 'Sevk tarihindeki kur' }, { v: 'siparis', n: 'Belge tarihindeki kur' }]), ' form__fields--1'))}
          ${TK ? satir('gecer', 'Geçerlilik Tarihi / Gün', alan(tar('gecer', 'Geçerlilik tarihi') + met('gecerGun', 'Geçerlilik süresi (gün)', 'inputmode="numeric" placeholder="Gün"'))) : satir('karsiNo', AL ? 'Tedarikçi Belge No' : 'Müşteri Sipariş No / Tarihi', alan(met('karsiNo', `${CR} belge no`, 'maxlength="30"') + tar('karsiTar', `${CR} belge tarihi`)))}
          ${TK && AL ? satir('ref', 'Teklif Ref. No', alan(met('ref', 'Teklif referans no', 'maxlength="20" placeholder="Aynı talep için istenen teklifleri birleştirir"'), ' form__fields--1')) : ''}
        </div>
        <div class="fi-stack">
          ${satir('teslim', 'Teslim / Sevk Tarihi', alan(tar('teslim', 'Teslim tarihi') + tar('sevkTar', 'Sevk tarihi')))}
          ${satir('odemePlan', 'Ödeme Planı / Vade', alan(sel('odemePlan', bos(T.ops('odemePlan'))) + `<div class="input-group sk-gun">${met('vade', 'Vade (gün)', 'inputmode="numeric"')}<span>gün</span></div>`))}
          ${satir('odemeSekli', 'Ödeme / Teslim Şekli', alan(sel('odemeSekli', bos(T.ops('odemeSekli'))) + sel('teslimSekli', bos(T.ops('teslimSekli')), 'Teslim şekli')))}
          ${satir('temsilci', AL ? 'Satınalma Sorumlusu' : 'Satış Temsilcisi', alan(sel('temsilci', SP.TEMSILCI), ' form__fields--1'))}
          ${satir('depo', AL ? 'Giriş Deposu' : 'Sevk Deposu', alan(sel('depo', E.DEPOLAR), ' form__fields--1'))}
          <div class="frow frow--switch"><span class="form__label">Fiyatlar</span><div class="form__switch"><label class="switch"><input type="checkbox" id="kdvDahil"><span class="switch__track" aria-hidden="true"></span><span>KDV dahil girilir</span></label></div></div>
        </div></div></section>
      <section class="card card--table"><header class="card__head"><h2>Kalemler <span class="rep-count" id="kalemSay"></span></h2><div class="sk-kbtn"><button class="btn btn--sm" type="button" id="btnTalep" hidden>${ic('list')}Talepten Getir</button><button class="btn btn--sm" type="button" id="btnSatir">${ic('plus')}Satır Ekle</button></div></header>
        <div class="table-wrap"><table class="lines sk-kalem"><thead id="kalemBas"></thead><tbody id="kalem"></tbody></table></div><div class="sk-not" id="listeNot" hidden></div></section>
      <section class="card"><header class="card__head"><h2>İskonto ve Toplamlar</h2></header><div class="form-flow">
        <div class="fi-stack">
          <div class="frow frow--adres"><label class="form__label" for="isk0">Belge İskontosu</label><div><div class="sk-isk" id="iskler"></div></div></div>
          ${satir('altIsk', `${AD} Altı İskonto`, `<div class="sk-isk"><div class="select sk-isec"><select id="altIsk"></select></div></div>`)}
          ${satir('acik', 'Açıklama', alan(met('acik', 'Açıklama', 'maxlength="120"'), ' form__fields--1'))}
          <div class="fis-uyari" id="risk" role="status" hidden></div>
        </div><dl class="mm-sum sk-top" id="toplam"></dl></div></section>
    </section>
    <section class="tab-panel" id="p-teslim" role="tabpanel" aria-labelledby="t-teslim" hidden>
      <section class="card"><header class="card__head"><h2>Teslimat</h2></header><div class="form-flow"><div class="fi-stack">
          ${satir('sevkCari', 'Sevk Edilecek Cari', alan(lkA('sevkCari', 'Sevk edilecek cari')))}
          ${satir('sevkSec', 'Kayıtlı Adresler', alan(sel('sevkSec', []), ' form__fields--1'))}
          ${satir('sevkAdres1', 'Sevk Adresi', adresA('sevkAdres', 'Sevk adresi'), { cls: ' frow--adres' })}
          ${satir('sevkIl', 'İl / İlçe', alan(met('sevkIl', 'İl') + met('sevkIlce', 'İlçe')))}
        </div><div class="fi-stack">
          ${satir('nakliye', 'Nakliye Şekli', alan(sel('nakliye', bos(T.ops('nakliyeSekli'))), ' form__fields--1'))}
          ${satir('nakliyeci', 'Nakliyeci', alan(sel('nakliyeci', bos(T.ops('nakliyeci'))), ' form__fields--1'))}
          ${TK ? '' : satir('istek', AL ? 'İhtiyaç Tarihi' : 'Müşteri İstek Tarihi', alan(tar('istek', AL ? 'İhtiyaç tarihi' : 'Müşteri istek tarihi'), ' form__fields--1'))}
        </div></div></section>
      <section class="card"><header class="card__head"><h2>Fatura Adresi ve Yetkili</h2></header><div class="form-flow"><div class="fi-stack">
          ${satir('fatAdres1', 'Fatura Adresi', adresA('fatAdres', 'Fatura adresi'), { cls: ' frow--adres' })}
          ${satir('fatIl', 'İl / İlçe', alan(met('fatIl', 'Fatura ili') + met('fatIlce', 'Fatura ilçesi')))}
        </div><div class="fi-stack">
          ${satir('yetkili', 'Yetkili Kişi', alan(met('yetkili', 'Yetkili kişi'), ' form__fields--1'))}
          ${satir('yetMail', 'E-posta / Telefon', alan(met('yetMail', 'E-posta', 'type="email"') + met('yetTel', 'Telefon', 'type="tel"')))}
        </div></div></section>
    </section>
    <section class="tab-panel" id="p-not" role="tabpanel" aria-labelledby="t-not" hidden>
      <section class="card"><header class="card__head"><h2>Not ve Banka</h2></header><div class="form-flow"><div class="fi-stack">
          <div class="frow frow--top"><label class="form__label" for="not">Not</label><div class="form__fields form__fields--1"><div class="textarea"><textarea id="not" rows="5" maxlength="1000"></textarea></div></div></div>
        </div><div class="fi-stack">
          ${satir('banka', 'Aracı Banka / Ref.', alan(met('banka', 'Aracı banka') + met('bankaRef', 'Aracı banka referansı')))}
          ${satir('muhabir', 'Muhabir Banka / Ref.', alan(met('muhabir', 'Muhabir banka') + met('muhabirRef', 'Muhabir banka referansı')))}
        </div></div></section>
    </section>
    <section class="tab-panel" id="p-bag" role="tabpanel" aria-labelledby="t-bag" hidden></section>`;

  $$('[role="tab"]').forEach((b, i, L) => { b.addEventListener('click', () => sekme(b)); b.addEventListener('keydown', (e) => { const n = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (n) { const y = L[(i + n + L.length) % L.length]; sekme(y); y.focus(); } }); });
  function sekme(b) { $$('[role="tab"]').forEach((x) => { const on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-selected', String(on)); $('#' + x.getAttribute('aria-controls')).hidden = !on; }); }

  /* ---------- Sarı alanlar ---------- */
  const urunler = [...S.SECIM.map((k) => ({ v: k.v, n: k.n })), ...T.load('hizmet').filter((h) => h.aktif !== false && (h.tip === YON || h.tip === 'Alış ve satış')).map((h) => ({ v: h.kod, n: h.ad }))];
  let doluyor = true;
  const lk = O.lookup({
    optionsOf: (inp) => (inp.dataset.lk === 'kod' ? urunler : E.cariler(AL ? '320' : '120')),
    onPick(inp, o) {
      if (doluyor) return;
      if (inp.dataset.lk === 'kod') { const l = lines[+inp.dataset.i]; if (!l) return; l.code = o ? o.v : ''; l.name = o ? kart(o.v).n : ''; l.unit = o ? kart(o.v).unit : ''; delete l.kdv; if (o) kartKural(l); if (o && !l.qty) l.qty = 1; if (o) { l.muh = !stokMu(l.code) || undefined; fiyatla(l); } cizKalem(); const n = $(`#kalem [data-f="qty"][data-i="${inp.dataset.i}"]`); if (n) { n.focus(); n.select(); } }
      if (inp.id === 'cari') { const c = T.load('cari').find((x) => x.kod === inp.value); if (c && mod !== 'duzelt') { if (c.para && c.para !== $('#para').value) { $('#para').value = c.para; paraDegisti(); } if (c.odeme) { $('#odemePlan').value = c.odeme; planVade(); } if (c.temsilci && [...$('#temsilci').options].some((x) => x.value === c.temsilci)) $('#temsilci').value = c.temsilci; } if (c) { $('#fatIl').value = c.il || ''; if (c.adres) $('#fatAdres1').value = c.adres; $('#yetMail').value = c.mail || ''; } cariKosul(c); listeyeGore(); }
      if (inp.id === 'sevkCari') adresCiz(true);
    },
  });

  /* ---------- Stok kartındaki alış / satış kuralları ---------- */
  function kartKural(l) {
    const k = S.KART.find((x) => x.v === l.code); delete l.carpan; delete l.iskYok; if (!k) return; const b = AL ? k.alBirim : k.satBirim;
    if (b && b !== k.unit && S.birimKat(l.code, b)) { l.unit = b; l.carpan = S.birimKat(l.code, b); } if (AL && k.kdvAlis) l.kdv = +k.kdvAlis; if (!AL && k.iskYok) { l.iskYok = true; l.isk = 0; } const h = S.kural(l.code, YON); if (h) toast(h, 'error');
  }
  const katOf = (l) => +l.carpan || 1;

  /* ---------- Cari karttan gelen iskonto ve sevk adresi ---------- */
  function cariKosul(c) {
    adresCiz(true); if (!c || mod === 'duzelt') return;
    const t = $('#tarih').value || today(), k = (c.iskonto || []).find((x) => (x.yon === 'Alış') === AL && (!x.bas || x.bas <= t) && (!x.bit || x.bit >= t)), l = k ? [k.k1, k.k2, k.k3].filter(Boolean) : [];
    if (l.length || cariIsk) { iskler = l.length ? l : ['']; cizIsk(); } cariIsk = !!l.length; if (c.kara) toast(`${c.ad} kara listede`, 'error'); else if (cariIsk) toast('Cari karttaki iskonto uygulandı');
  }
  const adresleri = () => (T.load('cari').find((x) => x.kod === ($('#sevkCari').value || $('#cari').value)) || {}).sevkAdres || [];
  function adresCiz(doldur) {
    const l = adresleri(), f = $('#sevkSec').closest('.frow'); f.hidden = !l.length; $('#sevkSec').innerHTML = sec([{ v: '', n: 'Elle girilen adres' }, ...l.map((a, i) => ({ v: String(i), n: `${a.ad || T.ad('adresTur', a.tur)} · ${[a.ilce, a.il].filter(Boolean).join(', ')}` }))], '');
    const i = doldur ? l.findIndex((a) => a.vars) : l.findIndex((a) => a.adres === $('#sevkAdres1').value); if (i >= 0) { $('#sevkSec').value = String(i); if (doldur) adresYaz(l[i]); } else if (doldur && adrOto) adresYaz({});
  }
  function adresYaz(a) { $('#sevkAdres1').value = a.adres || ''; $('#sevkAdres2').value = ''; $('#sevkAdres3').value = ''; $('#sevkIl').value = a.il || ''; $('#sevkIlce').value = a.ilce || ''; adrOto = !!a.adres; }
  $('#sevkSec').addEventListener('change', () => { const a = adresleri()[$('#sevkSec').value]; if (a) adresYaz(a); });

  /* ---------- Fiyat ---------- */
  // Fiyat listeleri KDV hariçtir; KDV dahil girişte vergi eklenir
  function fiyatla(l) {
    const f = !AL && T.param('fiyat.oto') === false ? null : SP.fiyat({ code: l.code, cari: $('#cari').value.trim(), para: $('#para').value, tarih: $('#tarih').value || today(), yon: YON, odeme: $('#odemeSekli').value, teslim: $('#teslimSekli').value, miktar: (l.qty || 1) * katOf(l) }), mal = !f && AL ? (S.KART.find((x) => x.v === l.code) || {}).maliyet : 0;
    if (mal) { l.price = round2(((mal * katOf(l)) / (num($('#kur').value) || 1)) * ($('#kdvDahil').checked ? 1 + SP.kdvOr(l) / 100 : 1)); l.isk = 0; l._oto = l.price; l._liste = ''; return; }
    l.price = f ? round2(f.fiyat * katOf(l) * ($('#kdvDahil').checked ? 1 + SP.kdvOr(l) / 100 : 1)) : 0; l.isk = f && !l.iskYok ? f.isk : 0; l._oto = l.price; l._liste = f ? f.liste : '';
  }
  // Elle değiştirilmemiş fiyatlar yeni cari, para birimi ya da tarihe göre yenilenir
  function listeyeGore() { let n = 0; lines.forEach((l) => { if (l.code && l._oto !== undefined && l.price === l._oto) { fiyatla(l); n += 1; } }); if (n) cizKalem(); else hesapla(); }
  function paraDegisti() { const p = $('#para').value; $('#kur').value = fmt6.format(KUR[p] || 1); $('#kur').readOnly = p === 'TRY'; $('#kurSec').closest('.frow').hidden = p === 'TRY'; listeyeGore(); cizKalem(); }
  function planVade() { const p = T.load('odemePlan').find((x) => x.kod === $('#odemePlan').value); if (p) $('#vade').value = N.planVadeler(p, $('#tarih').value || today()).pop().gun; }
  const planAyli = () => (T.load('odemePlan').find((x) => x.kod === $('#odemePlan').value) || {}).tip === 'ay';

  /* ---------- Kalemler ---------- */
  const sevkVar = () => !TK && rec && mod !== 'kopya' && lines.some((l) => l.sevk || l.kapali);
  function cizKalem() {
    const inc = mod === 'incele', sv = !TK && rec && (inc || sevkVar());
    const B = [['', 'Sıra', 44], ['', 'Stok / Hizmet Kodu', inc ? 168 : 194], ['', 'Ad', 0], ['n', 'Miktar', 84], ['', 'Birim', lines.some((l) => S.birimler(l.code).length > 1) ? 92 : 56], ['', 'Depo', 142], ['n', 'Birim Fiyat', 104], ['n', 'İsk. %', 66], ['', 'KDV %', 74], ['n', `Tutar (${$('#para').value})`, 112], ...(sv ? [['', AL ? 'Gelen' : 'Sevk', 138]] : inc ? [] : [['n', 'Stokta', 74]]), ...(inc ? [] : [['', '', 44]])];
    $('#kalemBas').innerHTML = `<tr>${B.map(([k, a, w]) => `<th class="${k ? 'col-num' : ''}"${w ? ` style="width:${w}px"` : ''}>${a || '<span class="sr-only">Sil</span>'}</th>`).join('')}</tr>`;
    $('#kalemSay').textContent = `${lines.filter((l) => l.code).length} kalem`;
    const y = (f, i, v, ad, m = 'decimal') => `<input class="input num" data-f="${f}" data-i="${i}" value="${v}" inputmode="${m}" autocomplete="off" aria-label="${ad}">`;
    $('#kalem').innerHTML = lines.length ? lines.map((l, i) => {
      const bag = !!(l.sevk || l.kapali), pct = l.qty ? Math.min(100, ((l.sevk || 0) / l.qty) * 100) : 0;
      const svH = l.kapali ? `<span class="rep-badge rep-badge--gray" title="${esc(l.neden || '')}">Kalan ${adet(l.qty - (l.sevk || 0))} kapatıldı</span>` : `<span class="sk-sevk" title="${AL ? 'Gelen' : 'Sevk edilen'} ${adet(l.sevk)}, kalan ${adet(SP.kalan(l))}"><span class="sp-cub"><i style="width:${pct}%"></i></span>${adet(l.sevk)} / ${adet(l.qty)}</span>`;
      const m = l.code && stokMu(l.code) ? S.mevcut(l.code, l.depot || $('#depo').value) : null;
      return `<tr><td class="num">${(i + 1) * 10}</td><td>${O.lkCell('kod', i, l.code, 'Stok / hizmet kodu', { req: 1, off: inc || bag })}</td><td class="mm-name" title="${esc(l.name)}">${esc(l.name || '')}${l.talep ? `<small class="sk-tlp">${esc(l.talep)}</small>` : ''}</td><td>${y('qty', i, l.qty ? adet(l.qty) : '', 'Miktar')}</td><td>${!inc && !bag && S.birimler(l.code).length > 1 ? `<div class="select"><select data-f="unit" data-i="${i}" aria-label="Birim">${sec(S.birimler(l.code).map((v) => ({ v, n: v })), l.unit)}</select></div>` : esc(l.unit || '')}${katOf(l) !== 1 ? `<small class="sk-tlp">${adet(l.qty * katOf(l))} ${esc(S.kart(l.code).unit)}</small>` : ''}</td>
        <td>${l.code && !stokMu(l.code) ? '–' : `<div class="select"><select data-f="depot" data-i="${i}" aria-label="Depo">${sec(E.DEPOLAR, l.depot || $('#depo').value)}</select></div>`}</td>
        <td>${y('price', i, l.price ? fmtF.format(l.price) : '', 'Birim fiyat')}</td><td>${l.iskYok ? '<span class="sk-tlp" title="Stok kartında iskonto kapalı">Kapalı</span>' : y('isk', i, l.isk ? adet(l.isk) : '', 'İskonto yüzdesi')}</td><td><div class="select"><select data-f="kdv" data-i="${i}" aria-label="KDV oranı">${sec([...new Set([...T.kdvler(), SP.kdvOr(l)])].map((v) => ({ v: String(v), n: String(v) })), String(SP.kdvOr(l)))}</select></div></td>
        <td class="num" data-tutar="${i}"></td>${sv ? `<td>${svH}</td>` : inc ? '' : `<td class="num" data-stok="${i}">${m === null ? '–' : adet(m)}</td>`}
        ${inc ? '' : `<td class="col-check"><button class="btn btn--icon btn--sm btn--danger-ghost" type="button" data-sil="${i}"${l.sevk ? ` disabled title="${AL ? 'Teslim alınmış' : 'Sevk edilmiş'} satır silinemez"` : ''} aria-label="Satırı sil">${ic('trash')}</button></td>`}</tr>`;
    }).join('') : `<tr class="empty"><td colspan="${B.length}"><div class="empty-state"><strong>Kalem yok</strong></div></td></tr>`;
    hesapla();
  }
  const satirEkle = (odak = true) => { lines.push({ code: '', name: '', unit: '', depot: $('#depo').value, qty: 0, price: 0, isk: 0, sevk: 0 }); cizKalem(); if (odak) $(`#kalem [data-lk="kod"][data-i="${lines.length - 1}"]`).focus(); };
  $('#btnSatir').addEventListener('click', () => satirEkle());
  // Onaylı talepte siparişe bağlanmamış satırlar seçilip kaleme taşınır
  $('#btnTalep').addEventListener('click', async () => {
    const A = TL.load().filter((t) => t.onay === 'Onaylandı').flatMap((t) => t.lines.map((l) => ({ t, l, kal: TL.kalan(l) - (TK ? 0 : lines.filter((x) => x.talep === t.no && x.code === l.code && !(rec && rec.lines.some((e) => e.talep === t.no && e.code === l.code))).reduce((s, x) => s + x.qty, 0)) })).filter((x) => x.kal > 0 && !lines.some((y) => y.talep === t.no && y.code === x.l.code)));
    if (!A.length) return toast('Bekleyen onaylı talep satırı yok', 'error');
    const v = await KM.onay({ baslik: 'Talepten getir', metin: 'Onaylı taleplerde siparişe bağlanmamış satırlar. Seçtikleriniz kalan miktarıyla eklenir.', evet: 'Ekle', form: `<div class="sk-tsec">${A.map((x, i) => `<label><input type="checkbox" name="t${i}"><span><b>${esc(x.l.name)}</b><small>${esc(x.t.no)} · ${esc(x.t.isteyen)} · ihtiyaç ${fmtDate(x.t.ihtiyac)}</small></span><em>${adet(x.kal)} ${esc(x.l.unit)}</em></label>`).join('')}</div>`, kontrol: (d) => (Object.keys(d).length ? '' : 'En az bir satır seçin') }); if (!v) return;
    lines = lines.filter((l) => l.code); A.forEach((x, i) => { if (!v[`t${i}`]) return; const l = { code: x.l.code, name: x.l.name, unit: x.l.unit, depot: x.t.depo || $('#depo').value, qty: x.kal, price: 0, isk: 0, sevk: 0, talep: x.t.no, ...(stokMu(x.l.code) ? {} : { muh: true }) }; if (!TK) { fiyatla(l); if (!l.price && x.l.fiyat) l.price = x.l.fiyat; } lines.push(l); if (!$('#istek') || $('#istek').value) return; $('#istek').value = x.t.ihtiyac || ''; });
    cizKalem(); toast(`${Object.keys(v).length} talep satırı eklendi`, 'success');
  });
  $('#kalem').addEventListener('click', (e) => { const b = e.target.closest('[data-sil]'); if (b) { lines.splice(+b.dataset.sil, 1); cizKalem(); } });
  $('#kalem').addEventListener('input', (e) => { const el = e.target.closest('input[data-f]'); if (!el) return; const v = parseNum(el.value), h = Number.isNaN(v) || v < 0 || (el.dataset.f === 'isk' && v > 100); el.classList.toggle('is-invalid', h); lines[+el.dataset.i][el.dataset.f] = h ? 0 : v; hesapla(); });
  $('#kalem').addEventListener('change', (e) => { const el = e.target.closest('select[data-f]'); if (!el) return; const l = lines[+el.dataset.i]; if (el.dataset.f === 'unit') { const e = katOf(l), y = S.birimKat(l.code, el.value), oto = l._oto !== undefined && l.price === l._oto; l.unit = el.value; if (y === 1) delete l.carpan; else l.carpan = y; if (oto) fiyatla(l); else l.price = round2((l.price / e) * y); return cizKalem(); } l[el.dataset.f] = el.dataset.f === 'kdv' ? +el.value : el.value; if (el.dataset.f === 'depot') cizKalem(); else hesapla(); });
  $('#kalem').addEventListener('focusout', (e) => { const el = e.target.closest('input[data-f]'); if (el && !el.classList.contains('is-invalid') && el.value.trim()) { const v = parseNum(el.value); el.value = v ? (el.dataset.f === 'price' ? fmtF : { format: adet }).format(v) : ''; } });
  // Son satırda Enter yeni satır açar
  $('#kalem').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input[data-f]')) { e.preventDefault(); if (+e.target.dataset.i === lines.length - 1 && lines[lines.length - 1].code) satirEkle(); else { const n = $(`#kalem [data-f="${e.target.dataset.f}"][data-i="${+e.target.dataset.i + 1}"]`); if (n) n.focus(); } } });

  // Yardım dokümanı: belge iskontosu elle yazılmaz, İskonto Tanım'daki kayıtlardan seçilir
  const iskTan = () => { const t = $('#tarih').value || today(); return T.load('iskonto').filter((x) => x.aktif !== false && x.sekil !== 'Tutar' && (!x.bas || x.bas <= t) && (!x.bit || x.bit >= t)); };
  const iskOran = (k) => (String(k).startsWith('#') ? +k.slice(1) || 0 : (T.load('iskonto').find((x) => x.kod === k) || {}).oran || 0);
  const iskSec = (k) => { const l = iskTan().map((x) => ({ v: x.kod, n: `${x.ad} (%${adet(x.oran)})` })); if (k && !l.some((x) => x.v === k)) l.push({ v: k, n: `%${adet(iskOran(k))} iskonto` }); return sec([{ v: '', n: 'İskonto yok' }, ...l], k); };
  const iskKodlar = (kod, or) => (kod && kod.length ? kod : (or || []).map((o) => (T.load('iskonto').find((x) => +x.oran === +o && x.aktif !== false) || { kod: '#' + o }).kod));
  /* ---------- Belge iskontoları: tek alan, "+" ile en çok üç ---------- */
  function cizIsk() {
    const inc = mod === 'incele';
    $('#iskler').innerHTML = iskler.map((v, i) => `<div class="select sk-isec"><select id="isk${i}" data-isk="${i}" aria-label="${i + 1}. belge iskontosu"${inc ? ' disabled' : ''}>${iskSec(v)}</select></div>${i && !inc ? `<button class="btn btn--icon btn--sm adres__sil" type="button" data-isk-sil="${i}" title="İskontoyu kaldır" aria-label="${i + 1}. iskontoyu kaldır">${ic('x')}</button>` : ''}`).join('') + (iskler.length < 3 && !inc ? `<button class="btn btn--icon btn--sm" type="button" id="iskEkle" title="Üzerine iskonto ekle" aria-label="Üzerine iskonto ekle">${ic('plus')}</button>` : '');
  }
  $('#iskler').addEventListener('click', (e) => { const s = e.target.closest('[data-isk-sil]'); if (s) { iskler.splice(+s.dataset.iskSil, 1); cizIsk(); return hesapla(); } if (e.target.closest('#iskEkle')) { iskler.push(''); cizIsk(); $(`#isk${iskler.length - 1}`).focus(); } });
  $('#iskler').addEventListener('change', (e) => { const el = e.target.closest('[data-isk]'); if (el) { iskler[+el.dataset.isk] = el.value; hesapla(); } });
  $('#altIsk').addEventListener('change', hesapla);

  /* ---------- Hesap ---------- */
  const belge = () => ({ para: $('#para').value, kur: num($('#kur').value) || 1, kdvDahil: $('#kdvDahil').checked, iskler: iskler.map(iskOran).filter(Boolean), altIsk: iskOran($('#altIsk').value), lines });
  function risk(b, h) {
    if (AL || mod === 'incele' || !N || !N.riskKontrol) return null;
    const cari = $('#cari').value, eski = !TK && mod === 'duzelt' && rec && rec.cari === cari && rec.durum === 'Açık' ? SP.kalanTutar(rec) * (rec.kur || 1) : 0, yeni = SP.kalanTutar({ ...b }) * (b.para === 'TRY' ? 1 : b.kur);
    return h.genel ? N.riskKontrol(cari, round2(yeni - eski), TK ? 'teklif' : 'siparis') : null;
  }
  function hesapla() {
    const b = belge(), h = SP.hesap(b), dv = b.para !== 'TRY';
    lines.forEach((l, i) => { const e = $(`[data-tutar="${i}"]`); if (e) e.textContent = fmt2.format(h.satir[i].net); const s = $(`[data-stok="${i}"]`); if (s && l.code && stokMu(l.code)) s.classList.toggle('fis-eksi', !AL && l.qty * katOf(l) > S.mevcut(l.code, l.depot || $('#depo').value)); });
    const R = (ad, k, eksi) => `<div><dt>${ad}</dt>${dv ? `<dd class="sk-dv">${eksi && h[k] ? '−' : ''}${fmt2.format(h[k])}</dd>` : ''}<dd>${eksi && h[k] ? '−' : ''}${fmt2.format(dv ? h.tl[k] : h[k])}</dd></div>`;
    const kd = [...new Set(lines.filter((l) => l.code).map(SP.kdvOr))];
    $('#toplam').innerHTML = `${dv ? `<div class="sk-top__b"><dt></dt><dd class="sk-dv">${b.para}</dd><dd>TL</dd></div>` : ''}${R('Mal tutarı', 'brut')}${h.isk ? R('İskonto', 'isk', 1) : ''}${h.alt ? R(`${AD} altı iskonto`, 'alt', 1) : ''}${R(`KDV${kd.length === 1 ? ` (%${kd[0]})` : ''}`, 'kdv')}<div class="mm-sum__grand"><dt>Genel toplam</dt>${dv ? `<dd class="sk-dv">${money(h.genel, b.para)}</dd>` : ''}<dd>${money(dv ? h.tl.genel : h.genel)}</dd></div>`;
    $('#toplam').classList.toggle('is-dv', dv);
    const ls = [...new Set(lines.map((l) => l._liste).filter(Boolean))], n = $('#listeNot'); n.hidden = mod === 'incele' || !ls.length; n.textContent = ls.length ? `Fiyat listesi: ${ls.join(', ')}. Fiyatı elle değiştirdiğiniz satır listeden kopar.` : '';
    const rk = risk(b, h), u = $('#risk'); u.hidden = !rk; if (rk) u.innerHTML = `${ic('alert', '')}<span>${esc(rk.mesaj)}</span>`;
    return { b, h, rk };
  }

  /* ---------- Alan olayları ---------- */
  $('#para').addEventListener('change', paraDegisti); $('#kur').addEventListener('input', hesapla); $('#kdvDahil').addEventListener('change', () => { lines.forEach((l) => { if (l.code && l._oto !== undefined && l.price === l._oto) fiyatla(l); }); cizKalem(); });
  $('#tarih').addEventListener('change', () => { listeyeGore(); if (planAyli()) planVade(); if (TK && $('#gecerGun').value) $('#gecerGun').dispatchEvent(new Event('input')); }); $('#odemePlan').addEventListener('change', planVade); ['#odemeSekli', '#teslimSekli'].forEach((x) => $(x).addEventListener('change', listeyeGore));
  // Miktara bağlı fiyat varsa miktar yazılınca fiyat yenilenir
  $('#kalem').addEventListener('change', (e) => { const el = e.target.closest('input[data-f="qty"]'), l = el && lines[+el.dataset.i]; if (!l || !l.code || l._oto === undefined || l.price !== l._oto) return; const eski = l.price; fiyatla(l); if (l.price === eski) return; const p = $(`#kalem [data-f="price"][data-i="${el.dataset.i}"]`); p.value = fmtF.format(l.price); const k = $(`#kalem [data-f="isk"][data-i="${el.dataset.i}"]`); if (k) k.value = l.isk ? adet(l.isk) : ''; hesapla(); });
  // Belge deposu değişince o depodaki satırlar da taşınır
  let depo0 = 'DP001'; $('#depo').addEventListener('change', (e) => { lines.forEach((l) => { if (!l.sevk && (!l.depot || l.depot === depo0)) l.depot = e.target.value; }); depo0 = e.target.value; cizKalem(); });
  if (TK) { $('#gecerGun').addEventListener('input', () => { const g = parseInt($('#gecerGun').value, 10); if (g >= 0 && $('#tarih').value) $('#gecer').value = gunEkle($('#tarih').value, g); }); $('#gecer').addEventListener('change', () => { $('#gecerGun').value = $('#gecer').value && $('#tarih').value ? gunFark($('#tarih').value, $('#gecer').value) : ''; }); }
  $('#page').addEventListener('input', (e) => { if (!e.target.dataset.f && e.target.dataset.isk === undefined && e.target.id !== 'altIsk') e.target.classList.remove('is-invalid'); });

  if (!TK) $('#karsiNo').addEventListener('change', () => { const n = $('#karsiNo').value.trim(), y = n && SX.load().find((x) => x.karsiNo === n && x.cari === $('#cari').value && (!rec || x.id !== rec.id)); if (y && (AL || T.param('ssp.ayniNo') !== 'İzin ver')) toast(AL ? `Bu tedarikçinin ${n} numaralı belgesi zaten kullanıldı: ${y.no}` : `Bu müşterinin ${n} numaralı siparişi zaten var: ${y.no}`, 'error'); });

  /* ---------- Kaydet ---------- */
  const ALAN = ['cari', 'hareket', 'tarih', 'para', 'kurSec', 'teslim', 'sevkTar', 'odemePlan', 'odemeSekli', 'teslimSekli', 'temsilci', 'depo', 'acik', 'sevkCari', 'sevkIl', 'sevkIlce', 'nakliye', 'nakliyeci', 'fatIl', 'fatIlce', 'yetkili', 'yetMail', 'yetTel', 'not', 'banka', 'bankaRef', 'muhabir', 'muhabirRef', ...(TK ? ['gecer', ...(AL ? ['ref'] : [])] : ['karsiNo', 'karsiTar', 'istek'])];
  const AK = { sevkAdres: 'sevkAdres', fatAdres: 'fatAdres' };
  function hata(s, m) { const el = $(s); if (el) { const p = el.closest('.tab-panel'); if (p && p.hidden) sekme($(`[aria-controls="${p.id}"]`)); el.classList.add('is-invalid'); el.focus(); } toast(m, 'error'); return false; }
  function kaydet() {
    const v = Object.fromEntries(ALAN.map((k) => [k, $('#' + k).value.trim()])), L = lines.filter((l) => l.code || l.qty || l.price);
    if (!v.cari) return hata('#cari', `${CR} seçin`);
    if (!v.tarih) return hata('#tarih', 'Belge tarihini girin'); if (v.tarih > today()) return hata('#tarih', 'Belge tarihi bugünden sonra olamaz');
    const si = !TK && T.tarihKural(AL ? 'Satınalma Siparişi' : 'Satış Siparişi', v.tarih); if (si) return hata('#tarih', si);
    if (!(num($('#kur').value) > 0)) return hata('#kur', 'Kur sıfırdan büyük olmalı');
    if (v.teslim && v.teslim < v.tarih) return hata('#teslim', 'Teslim tarihi belge tarihinden önce olamaz'); if (v.sevkTar && v.sevkTar < v.tarih) return hata('#sevkTar', 'Sevk tarihi belge tarihinden önce olamaz'); if (v.sevkTar && v.teslim && v.sevkTar > v.teslim) return hata('#sevkTar', 'Sevk tarihi teslim tarihinden sonra olamaz');
    if (!TK && !AL && !v.teslim && T.param && T.param('ssp.zorunlu')) return hata('#teslim', 'Teslim tarihi zorunlu (modül parametresi)'); if (!TK && !AL && !v.sevkTar && T.param('ssp.sevkZor')) return hata('#sevkTar', 'Sevk tarihi zorunlu (modül parametresi)'); if (!TK && !AL && v.karsiNo && T.param('ssp.ayniNo') === 'Engelle') { const y = SX.load().find((x) => x.karsiNo === v.karsiNo && x.cari === v.cari && (!rec || x.id !== rec.id)); if (y) return hata('#karsiNo', `Bu müşterinin ${v.karsiNo} numaralı siparişi zaten var: ${y.no}`); } if (TK && v.gecer && v.gecer < v.tarih) return hata('#gecer', 'Geçerlilik tarihi belge tarihinden önce olamaz');
    const vd = $('#vade').value.trim(); if (vd && !/^\d+$/.test(vd)) return hata('#vade', 'Vade gün sayısı olmalı');
    if (!L.length) { sekme($('#t-genel')); toast('En az bir kalem ekleyin', 'error'); return false; }
    for (const l of L) { const i = lines.indexOf(l), nr = (i + 1) * 10; if (!l.code) return hata(`#kalem [data-lk="kod"][data-i="${i}"]`, `${nr}. satırda ürün seçin`); if (!(l.qty > 0)) return hata(`#kalem [data-f="qty"][data-i="${i}"]`, `${nr}. satırda miktar girin`); if (!(l.price > 0) && !(TK && AL)) return hata(`#kalem [data-f="price"][data-i="${i}"]`, `${nr}. satırda fiyat girin`); if (mod !== 'kopya' && l.sevk && l.qty < l.sevk) return hata(`#kalem [data-f="qty"][data-i="${i}"]`, `${l.name}: ${adet(l.sevk)} ${l.unit} ${SV}; miktar bunun altına inemez`); const kr = !l.kapali && S.kural(l.code, YON, l.qty * katOf(l)); if (kr) return hata(`#kalem [data-f="qty"][data-i="${i}"]`, kr); }
    const bz = $$('#page .is-invalid')[0]; if (bz) return hata('#' + (bz.id || 'page'), 'Hatalı alanları düzeltin');
    // Teklif miktarı talebi ancak parametre açıksa aşar; siparişte talebin kalanı aşılırsa fazlası serbesttir
    if (AL && TK && T.param && !T.param('atk.asim')) for (const l of L.filter((x) => x.talep)) { const t = TL.load().find((x) => x.no === l.talep), k = t && t.lines.find((x) => x.code === l.code); if (k && l.qty > k.qty) return hata(`#kalem [data-f="qty"][data-i="${lines.indexOf(l)}"]`, `${l.name}: talep ${adet(k.qty)} ${l.unit}; teklif miktarı talebi aşamaz (modül parametresi)`); }
    const ze = !TK && T.formKural(AL ? 'Satınalma Siparişi' : 'Satış Siparişi'); if (ze) return hata(ze.el.id ? '#' + ze.el.id : `#kalem [data-f="${ze.el.dataset.f}"][data-i="${ze.el.dataset.i}"]`, ze.m);
    const { b, rk } = hesapla(); if (rk && rk.davranis === 'Engelle') { sekme($('#t-genel')); $('#risk').scrollIntoView({ block: 'center' }); toast('Risk limiti aşıldığı için kaydedilemez', 'error'); return false; }
    const x = { ...v, vade: vd === '' ? 0 : +vd, kur: b.para === 'TRY' ? 1 : b.kur, kdvDahil: b.kdvDahil, iskler: b.iskler, iskKod: iskler.filter(Boolean), altIsk: b.altIsk, altIskKod: $('#altIsk').value, lines: L.map(({ _oto, _liste, ...l }) => ({ ...l, sevk: l.sevk || 0 })) };
    Object.entries(AK).forEach(([k, id]) => { x[k] = [1, 2, 3].map((n) => $(`#${id}${n}`).value.trim()).filter(Boolean); });
    const esk = AL && !TK && mod === 'duzelt' ? rec.lines.map((l) => ({ ...l })) : [];
    let y; const duz = mod === 'duzelt', rev = duz && qs.get('rev');
    if (duz) y = D.guncelle(rec.id, (k) => { if (rev) { const g = SP.hesap(k); (k.gecmis = k.gecmis || []).push({ rev: k.rev || 0, tarih: k.revTar || k.tarih, genel: g.genel, para: k.para }); k.rev = (k.rev || 0) + 1; k.revTar = today(); } Object.assign(k, x); if (!TK) SX.durumla(k); });
    else y = D.ekle({ ...x, durum: 'Açık', ...(TK ? { rev: 0 } : {}) });
    if (AL && !TK) SP.talepFark(esk, y.lines);
    toast(`${y.no} ${rev ? `${y.rev}. revizyon olarak kaydedildi` : duz ? 'güncellendi' : 'kaydedildi'} · ${money(SP.hesap(y).genel, y.para)}`, 'success');
    qs.delete('rev'); history.replaceState(null, '', `?id=${y.id}`); ac(y, 'duzelt'); return y.id;
  }

  /* ---------- Belge akışı ve bağlı belgeler ---------- */
  const icerir = (a, no) => String(a || '').split(/,\s*/).includes(no);
  function zincir(r) {
    const sip = TK ? SX.load().filter((x) => icerir(r.siparis, x.no) || icerir(x.teklif, r.no)) : [r], tek = TK ? [r] : ST.load().filter((x) => icerir(r.teklif, x.no)), irs = I.load().filter((x) => sip.some((s) => icerir(x.siparis, s.no))), fat = F.load().filter((x) => sip.some((s) => icerir(x.siparis, s.no)) || irs.some((i) => icerir(x.irs, i.no)));
    const tlp = AL ? TL.load().filter((t) => [...tek, ...sip].some((b) => b.lines.some((l) => l.talep === t.no))) : [];
    return { tlp, tek, sip, irs, fat };
  }
  const YOL = { tek: `${YN}-teklif-karti.html`, sip: `${YN}-siparis-karti.html`, irs: 'irsaliye-giris.html', fat: 'index.html' }, ADIM = [...(AL ? ['tlp'] : []), 'tek', 'sip', 'irs', 'fat'], yolu = (k, x) => (k === 'tlp' ? `satinalma-talep.html?sec=${x.id}` : `${YOL[k]}?id=${x.id}&mod=incele`), ADL = { tlp: 'Talep', tek: 'Teklif', sip: 'Sipariş', irs: 'İrsaliye', fat: 'Fatura' };
  const bagTutar = (k, x) => (k === 'tlp' ? round2(x.lines.reduce((s, l) => s + l.qty * (l.fiyat || 0), 0)) : k === 'tek' || k === 'sip' ? SP.hesap(x).genel : k === 'irs' ? round2(I.total(x)) : round2(F.total(x)));
  function cizAkis() {
    const el = $('#akis'); el.hidden = !rec || mod !== 'incele'; if (el.hidden) { $('#p-bag').innerHTML = `<section class="card"><div class="empty-state sk-bos"><strong>${rec ? 'Bağlı belgeler İncele ekranında görünür' : 'Kaydedince bağlı belgeler burada görünür'}</strong></div></section>`; return; }
    const z = zincir(rec), acik = rec.durum === 'Açık', q = rec.lines.reduce((s, l) => s + l.qty, 0), sv = rec.lines.reduce((s, l) => s + (l.sevk || 0), 0), kend = TK ? 'tek' : 'sip';
    const adim = (k) => { const L = z[k], bu = k === kend, son = L[L.length - 1]; return `<li class="${bu ? 'is-bu' : L.length ? 'is-tamam' : ''}"><small>${ADL[k]}</small>${bu ? `<b>${esc(rec.no)}</b>` : L.length === 1 ? `<a href="${yolu(k, son)}">${esc(son.no)}</a>` : L.length ? `<button type="button" data-bag>${L.length} ${ADL[k].toLocaleLowerCase('tr-TR')}</button>` : `<span>${k === 'tlp' ? 'Talepten gelmedi' : k === 'tek' ? 'Tekliften gelmedi' : 'Henüz yok'}</span>`}</li>`; };
    const B = TK ? [['kapat', 'Teklifi kapat', 'x', acik], ['ac', 'Yeniden aç', 'refresh', rec.durum === 'Kapalı'], ['rev', 'Revize et', 'refresh', acik], ['fiyat', 'Fiyat Gir', 'duzelt', acik && durum(rec) === 'Fiyat bekliyor', 1], ['cevir', 'Sipariş Oluştur', 'cart', acik && durum(rec) !== 'Fiyat bekliyor', 1]]
      : [['kapat', 'Kalanı kapat', 'x', acik], ['ac', 'Yeniden aç', 'refresh', rec.lines.some((l) => l.kapali)], ['fatura', 'Fatura Oluştur', 'receipt', acik], ['irsaliye', 'İrsaliye Oluştur', 'truck', acik, 1]];
    el.innerHTML = `<ol class="sk-adim">${ADIM.map(adim).join('')}</ol><div class="sk-durum">${rozet(durum(rec))}${!TK && sv ? `<span class="sk-sevk"><span class="sp-cub"><i style="width:${Math.round((sv / q) * 100)}%"></i></span>${adet(sv)} / ${adet(q)} ${SV}</span>` : ''}${rec.neden || (rec.lines.find((l) => l.kapali) || {}).neden ? `<small>${esc(rec.neden || rec.lines.find((l) => l.kapali).neden)}</small>` : ''}</div>
      <div class="sk-is">${B.filter((b) => b[3]).map(([id, ad, ikon, , asil]) => `<button class="btn${asil ? ' btn--koyu' : ''}" type="button" data-ak="${id}">${ic(ikon, '')}<span>${ad}</span></button>`).join('')}</div>`;
    const T1 = ADIM.filter((k) => k !== kend).flatMap((k) => z[k].map((x) => ({ k, x }))), G = rec.gecmis || [];
    $('#p-bag').innerHTML = `<section class="card card--table"><header class="card__head"><h2>Bağlı Belgeler <span class="rep-count">${T1.length}</span></h2></header>${T1.length ? `<div class="table-wrap sk-bagt"><table class="lines" style="min-width:560px"><thead><tr><th>Belge</th><th>Belge No</th><th>Tarih</th><th class="col-num">Tutar</th><th>Durum</th></tr></thead><tbody>${T1.map(({ k, x }) => `<tr><td>${ADL[k]}</td><td><a href="${yolu(k, x)}">${esc(x.no)}</a></td><td>${fmtDate(x.tarih)}</td><td class="num">${money(bagTutar(k, x), x.para)}${k === 'irs' || k === 'tlp' ? ' <small>+ KDV</small>' : ''}</td><td>${rozet(k === 'sip' ? SX.etiket(x, AL) : k === 'tlp' ? x.onay : x.durum)}</td></tr>`).join('')}</tbody></table></div>` : `<div class="empty-state sk-bos"><strong>Bu ${AD.toLocaleLowerCase('tr-TR')} için başka belge yok</strong></div>`}</section>
      ${G.length ? `<section class="card card--table"><header class="card__head"><h2>Önceki Revizyonlar</h2></header><div class="table-wrap sk-bagt"><table class="lines" style="min-width:420px"><thead><tr><th>Revizyon</th><th>Tarih</th><th class="col-num">Genel Toplam</th></tr></thead><tbody>${G.map((g) => `<tr><td>${g.rev ? `${g.rev}. revizyon` : 'İlk teklif'}</td><td>${fmtDate(g.tarih)}</td><td class="num">${money(g.genel, g.para)}</td></tr>`).join('')}</tbody></table></div></section>` : ''}`;
  }
  $('#akis').addEventListener('click', (e) => { if (e.target.closest('[data-bag]')) return sekme($('#t-bag')); const b = e.target.closest('[data-ak]'); if (b) IS[b.dataset.ak](); });
  const NEDEN = (AL ? ['Tedarikçi gönderemiyor', 'Fiyat yüksek', 'İhtiyaç kalmadı', 'Süresi geçti', 'Mükerrer kayıt', 'Diğer'] : ['Müşteri vazgeçti', 'Fiyat uygun değil', 'Stok yok', 'Süresi geçti', 'Mükerrer kayıt', 'Diğer']).map((v) => ({ v, n: v }));
  const tazele = (r, m) => { ac(r, 'incele'); toast(m, 'success'); };
  const IS = {
    irsaliye: () => git(`irsaliye-giris.html?siparis=${rec.id}${AL ? '&alis' : ''}`), fatura: () => git(`index.html?siparis=${rec.id}${AL ? '&alis' : ''}`), rev: () => git(`${FORM}?id=${rec.id}&rev=1`), fiyat: () => git(`${FORM}?id=${rec.id}`),
    async cevir() {
      const gec = durum(rec) === 'Süresi doldu', h = SP.hesap(rec); if (!(await KM.onay({ baslik: `${rec.no} siparişe çevrilsin mi?`, metin: `${gec ? `Teklifin süresi ${fmtDate(rec.gecer)} tarihinde doldu. ` : ''}${rec.lines.length} kalem, ${money(h.genel, rec.para)} tutarında sipariş açılır; fiyat ve iskontolar teklifteki gibi kalır.`, evet: 'Sipariş Oluştur' }))) return;
      const y = SX.tekliften(rec); D.guncelle(rec.id, (x) => { x.durum = 'Siparişe dönüştü'; x.siparis = y.no; }); try { sessionStorage.setItem('girus.bildirim', JSON.stringify([`${y.no} siparişi oluştu`, 'success'])); } catch (e) { /* yoksay */ } git(`${YN}-siparis-karti.html?id=${y.id}&mod=incele`);
    },
    async kapat() {
      const v = await KM.onay({ baslik: `${rec.no} kapatılsın mı?`, metin: TK ? 'Kapatılan teklif siparişe çevrilemez; isterseniz yeniden açabilirsiniz.' : `${AL ? 'Henüz gelmemiş' : 'Sevk edilmemiş'} ${adet(rec.lines.reduce((s, l) => s + SP.kalan(l), 0))} birim artık beklenmez. İsterseniz yeniden açabilirsiniz.`, evet: 'Kapat', form: `<label class="form__label" for="kNeden">Neden</label><div class="select"><select id="kNeden" name="neden">${sec(AL && T.param && T.param('sas.neden') === false ? bos(NEDEN) : NEDEN)}</select></div><label class="form__label" for="kNot">Not</label><input class="input" id="kNot" name="not" maxlength="120" autocomplete="off">`, kontrol: (x) => (x.neden === 'Diğer' && !x.not.trim() ? 'Diğer seçildiğinde not yazın' : '') }); if (!v) return;
      const n = [v.neden, v.not.trim()].filter(Boolean).join(' · '); tazele(D.guncelle(rec.id, (x) => { x.lines.forEach((l) => { if (TK || SP.kalan(l) > 0) { l.kapali = true; l.neden = n; } }); if (TK) { x.durum = 'Kapalı'; x.neden = n; } else SX.durumla(x); }), `${rec.no} kapatıldı`);
    },
    ac() { tazele(D.guncelle(rec.id, (x) => { x.lines.forEach((l) => { delete l.kapali; delete l.neden; }); if (TK) { x.durum = 'Açık'; delete x.neden; } else SX.durumla(x); }), `${rec.no} yeniden açıldı`); },
  };
  $('#btnYazdir').addEventListener('click', () => { $$('.dropdown.is-open').forEach((d) => d.classList.remove('is-open')); const b = { ...belge(), lines: lines.filter((l) => l.code) }; if (!b.lines.length) return toast('Yazdırılacak kalem yok', 'error'); window.EORTAK.yazdirAlani(SP.yazdirHtml({ ...b, isyeri: 'ZDTEST', no: $('#no').value || 'Taslak', tarih: $('#tarih').value, teslim: $('#teslim').value, gecer: TK ? $('#gecer').value : '', cari: $('#cari').value }, AL && TK ? 'Teklif İsteme Formu' : ADU)); });

  /* ---------- Kaydı aç ---------- */
  function ac(r, m) {
    doluyor = true; mod = m; rec = m === 'incele' || m === 'duzelt' ? r : null; const kl = rec ? kilit(rec) : ''; if (kl) mod = 'incele';
    const b = r || { hareket: Object.keys(D.HAREKET)[0], para: 'TRY', kur: 1, temsilci: 'CURGEN', depo: 'DP001', vade: 30, odemePlan: 'V30', lines: [] }, kop = m === 'kopya', inc = mod === 'incele';
    ALAN.forEach((k) => { $('#' + k).value = b[k] || ''; });
    if (!r || kop) { $('#tarih').value = today(); ['teslim', 'sevkTar', 'gecer', 'karsiNo', 'karsiTar', 'istek'].forEach((k) => { if ($('#' + k)) $('#' + k).value = ''; }); }
    if (TK && !r) $('#gecer').value = gunEkle(today(), 15);
    $('#depo').value = b.depo || (b.lines[0] && b.lines[0].depot) || 'DP001'; depo0 = $('#depo').value; $('#kurSec').value = b.kurSec || 'sevk'; $('#temsilci').value = b.temsilci || 'CURGEN'; $('#vade').value = b.vade ?? 30;
    lk.setById('cari', b.cari || ''); lk.setById('sevkCari', b.sevkCari || '');
    $('#no').value = rec ? rec.no : ''; $('#kur').value = fmt6.format(kop ? KUR[b.para] || 1 : b.kur || 1); $('#kdvDahil').checked = !!b.kdvDahil; const ak = b.altIskKod || (b.altIsk ? iskKodlar([], [b.altIsk])[0] : ''); $('#altIsk').innerHTML = iskSec(ak);
    if (TK) $('#gecerGun').value = $('#gecer').value ? gunFark($('#tarih').value, $('#gecer').value) : '';
    Object.entries(AK).forEach(([k, id]) => [1, 2, 3].forEach((n) => { $(`#${id}${n}`).value = (b[k] || [])[n - 1] || ''; }));
    iskler = iskKodlar(b.iskKod, b.iskler); if (!iskler.length) iskler = [''];
    lines = b.lines.map((l) => { const y = { ...l }; if (kop) ['sevk', 'kapali', 'neden', 'teklif'].forEach((k) => delete y[k]); return y; });
    const sv = sevkVar();
    $$('#page input, #page textarea').forEach((e) => { if (e.type === 'checkbox') e.disabled = inc; else if (e.tabIndex !== -1) e.readOnly = inc; }); $$('#page .form-flow select, #page [data-lk-btn]').forEach((e) => { e.disabled = inc; });
    $('#kur').readOnly = inc || b.para === 'TRY'; $('#kurSec').closest('.frow').hidden = b.para === 'TRY'; $('#btnSatir').hidden = inc; $('#btnTalep').hidden = inc || !AL;
    // Teslim başlamış siparişte teslim tarihi modül parametresi açıksa değişir
    if (!TK && !inc && rec && rec.lines.some((l) => l.sevk) && T.param && !T.param(AL ? 'sas.teslim' : 'ssp.teslim')) ['#teslim', '#sevkTar'].forEach((x) => { $(x).readOnly = true; $(x).title = `${AL ? 'Teslim alınmış' : 'Sevk edilmiş'} siparişte değişmez (modül parametresi)`; });
    // Belge tarihi kayıttan sonra değişmez
    if (rec && !inc) { $('#tarih').readOnly = true; $('#tarih').title = 'Belge tarihi kayıttan sonra değişmez'; }
    // Sevk başladıysa müşteri ve para birimi değişmez
    if (sv && !inc) { $('#cari').readOnly = true; $('#cari').parentElement.querySelector('button').disabled = true; $('#para').disabled = true; $('#kdvDahil').disabled = true; ['#cari', '#para'].forEach((s) => { $(s).title = `${AL ? 'Teslim alınmış' : 'Sevk edilmiş'} siparişte değişmez`; }); }
    cariIsk = false; adrOto = false; adresCiz(false);
    cizIsk(); cizKalem(); if (!lines.length && !inc) satirEkle(false);
    const no = rec ? rec.no : '', rev = rec && TK && rec.rev ? ` · ${rec.rev}. revizyon` : '', rv = qs.get('rev') && mod === 'duzelt';
    $('#baslik').textContent = rec ? `${AD} · ${no}` : `Yeni ${ADU}`; document.title = `${rec ? no : `Yeni ${AD}`} · girus`; $('#crumbCur').textContent = rec ? no : `Yeni ${AD}`;
    $('#alt').textContent = rv ? `Kaydedince ${rec.rev + 1}. revizyon olur; önceki tutar Bağlı Belgeler sekmesinde saklanır.` : rec ? `${E.cariAd(rec.cari)} · ${durum(rec)}${rev}` : kop ? 'Kalemler kopyalandı; belge numarası kaydedince verilir.' : AL ? (TK ? 'Tedarikçiyi ve istediğiniz ürünleri girin; fiyatı boş bırakıp tedarikçi bildirince yazabilirsiniz.' : 'Tedarikçiyi seçin; kalemleri tek tek ekleyin ya da onaylı taleplerden getirin.') : 'Müşteriyi seçin, kalemleri ekleyin; fiyatlar müşterinin fiyat listesinden gelir.';
    cizAkis(); doluyor = false;
    const sil = rec ? (!TK && rec.lines.some((l) => l.sevk) ? `${AL ? 'Teslim alınan' : 'Sevk edilen'} sipariş silinemez` : TK && rec.durum === 'Siparişe dönüştü' ? 'Siparişe dönüşen teklif silinemez' : '') : '';
    KM.kur({ mod, ad: ADU.replace(/ (.)/, (m) => m.toLocaleLowerCase('tr-TR')), form: FORM, liste: LISTE, id: rec && rec.id, no, kilit: kl, silinmez: sil, idler: D.load().sort((x, y) => y.tarih.localeCompare(x.tarih) || y.no.localeCompare(x.no)).map((x) => x.id), kaydet,
      sil: () => (TK ? ST.save(ST.load().filter((x) => x.id !== rec.id)) : SX.sil(rec.id)), silMetni: !TK && rec && rec.teklif ? `Bu işlem geri alınamaz. ${rec.teklif} teklifi yeniden açılır.` : '',
      imza: () => JSON.stringify([ALAN.map((k) => $('#' + k).value), $('#kur').value, $('#vade').value, $('#altIsk').value, $('#kdvDahil').checked, iskler, Object.values(AK).map((id) => [1, 2, 3].map((n) => $(`#${id}${n}`).value)), lines.filter((l) => l.code || l.qty).map(({ _oto, _liste, ...l }) => l)]) });
  }
  O.shell(); if (!TK) { const ek = AL ? 'Satınalma Siparişi' : 'Satış Siparişi'; T.zorunluIsaret(ek); T.yetkiUygula(ek); }
  ac(src || null, qs.has('kopya') ? 'kopya' : !src ? 'yeni' : qs.get('mod') === 'incele' ? 'incele' : 'duzelt');
  if (!src && qs.get('cari')) { lk.setById('cari', qs.get('cari')); }
})();
