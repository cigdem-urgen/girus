/* =========================================================
   girus · Genel Bakış (ana sayfa)
   Göstergeler mevcut kayıtlardan hesaplanır; aynı rakam ilgili raporda da görünür:
   kasa/banka → bakiye raporları, vadesi geçen → Cari Ödeme-Tahsilat Raporu, satış/alış → faturalar.
   Yerleşim, seçili aralık ve kategori tarayıcıda saklanır (girus.genelBakis.v1).
   ========================================================= */
(() => {
  const O = window.ORTAK, N = window.FINANS, F = window.FATURA, I = window.IRSALIYE, SP = window.SIPARIS, S = window.STOK, T = window.TANIM, E = window.EBELGE;
  const { $, $$, esc, toast, fmt2, fmtDate, money, round2, today, read, write, ic } = O, KEY = 'girus.genelBakis.v1', DRENK = '#1F5FD6', ARENK = '#F47230';
  const gun = (t, g) => { const d = new Date(t + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + g); return d.toISOString().slice(0, 10); }, fark = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
  const AY = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'], tam = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }), kisaTar = (t) => `${+t.slice(8)} ${AY[+t.slice(5, 7) - 1]}`;
  const kisa = (n) => { const a = Math.abs(n); return a >= 1e9 ? `${(n / 1e9).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} mr` : a >= 1e6 ? `${(n / 1e6).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} mn` : a >= 1e4 ? `${(n / 1e3).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} bin` : tam.format(n); };
  const lira = (n) => `${tam.format(Math.round(n))}\u00a0₺`, para = (n, p) => money(n, p);

  /* ---------- Aralık ---------- */
  const ARALIK = [['gun', 'Bugün'], ['hafta', 'Bu hafta'], ['ay', 'Bu ay'], ['g30', 'Son 30 gün'], ['yil', 'Bu yıl']];
  const aralik = (k) => { const t = today(), h = (new Date(t + 'T00:00:00Z').getUTCDay() + 6) % 7; return { gun: [t, t], hafta: [gun(t, -h), t], ay: [t.slice(0, 8) + '01', t], g30: [gun(t, -29), t], yil: [t.slice(0, 4) + '-01-01', t] }[k]; };
  const VARS = [['trend', 2], ['isler', 1], ['kasa', 1], ['banka', 1], ['cek', 1], ['musteri', 1], ['tedarikci', 1]].map(([id, en]) => ({ id, en }));
  const st = Object.assign({ yer: VARS, on: 'g30', kat: '' }, read(KEY, {})); let bas, bit, duzen = false, zaman = null; const tablo = new Set();
  const sakla = () => write(KEY, { yer: st.yer, on: st.on, kat: st.kat, ...(st.on ? {} : { bas, bit }) });
  [bas, bit] = (st.on && aralik(st.on)) || [st.bas || aralik('g30')[0], st.bit || today()];

  /* ---------- Hesap ---------- */
  const fatlar = (a, b) => F.load().filter((r) => !['İptal', 'Taslak'].includes(r.durum) && r.tarih >= a && r.tarih <= b).map((r) => ({ ...r, alis: (r.tip || F.tipOf(r.hareket)) === 'Alış', tl: round2(F.total(r) * (r.kur || 1)) }));
  const top = (l, k = 'tl') => round2(l.reduce((s, x) => s + x[k], 0));
  const hesapB = (L) => L().map((k) => { const b = round2(N.hareket(k.kod).filter((h) => h.tarih <= bit).reduce((s, h) => s + h.borc - h.alacak, 0)); return { kod: k.kod, ad: k.ad, para: k.para, b, tl: round2(b * k.kur), aktif: k.aktif !== false }; }).filter((k) => k.b || k.aktif);
  const acikVade = () => T.gorCariler().reduce((o, c) => { const y = N.yaslandir(c.kod), g = (l) => l.filter((h) => fark(today(), h.vade) < 0); const b = g(y.acikB); if (b.length) { o.tl += b.reduce((s, h) => s + h.k, 0); o.n += b.length; } return o; }, { tl: 0, n: 0 });
  const cariler = (alis) => { const m = {}; fatlar(bas, bit).filter((r) => r.alis === alis).forEach((r) => { const x = (m[r.cari] = m[r.cari] || { kod: r.cari, ad: E.cariAd(r.cari), tl: 0, n: 0 }); x.tl = round2(x.tl + r.tl); x.n += 1; }); return Object.values(m).sort((a, b) => b.tl - a.tl); };
  // Aralık uzadıkça sütunlar günden haftaya, haftadan aya döner
  function kovalar() {
    const n = fark(bas, bit) + 1, K = []; let a = bas;
    while (a <= bit && K.length < 60) { let b; if (n <= 14) b = a; else if (n <= 92) b = gun(a, 6 - ((new Date(a + 'T00:00:00Z').getUTCDay() + 6) % 7)); else { const d = new Date(Date.UTC(+a.slice(0, 4), +a.slice(5, 7), 0)); b = d.toISOString().slice(0, 10); } if (b > bit) b = bit; K.push({ a, b, ad: n <= 14 ? kisaTar(a) : n <= 92 ? (a === b ? kisaTar(a) : a.slice(5, 7) === b.slice(5, 7) ? `${+a.slice(8)}–${kisaTar(b)}` : `${kisaTar(a)}–${kisaTar(b)}`) : AY[+a.slice(5, 7) - 1] + (bas.slice(0, 4) !== bit.slice(0, 4) ? ` ${a.slice(2, 4)}` : '') }); a = gun(b, 1); }
    const L = fatlar(bas, bit); K.forEach((k) => { const l = L.filter((r) => r.tarih >= k.a && r.tarih <= k.b); k.s = top(l.filter((r) => !r.alis)); k.t = top(l.filter((r) => r.alis)); }); return K;
  }

  /* ---------- Çizim parçaları ---------- */
  const bosluk = (m, dg = true) => `<div class="gb-bos"><p>${m}</p>${dg ? '<button class="btn btn--sm" type="button" data-yil>Bu yılın tamamını göster</button>' : ''}</div>`;
  const tabloHtml = (K, L) => `<div class="gb-tb"><table><thead><tr>${K.map(([a, s]) => `<th${s ? ' class="num"' : ''}>${a}</th>`).join('')}</tr></thead><tbody>${L.map((r) => `<tr>${r.map((v, i) => `<td${K[i][1] ? ' class="num"' : ''}>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  // Yatay çubuk: eksi değer varsa sıfır çizgisi içeri alınır, eksiler kırmızı ve eksi işaretlidir
  function cubuklar(L) {
    const mx = Math.max(0, ...L.map((x) => x.v)), mn = Math.min(0, ...L.map((x) => x.v)), g = mx - mn || 1, sif = (-mn / g) * 100;
    return `<ul class="gb-cb">${L.map((x) => { const w = (Math.abs(x.v) / g) * 100; return `<li><a href="${x.url}" title="${esc(x.ip)}"><span class="gb-cb__ad">${esc(x.ad)}</span><b>${x.yaz}</b><span class="gb-cb__iz">${x.v ? `<i class="${x.v < 0 ? 'is-eksi' : ''}" style="width:max(3px,${w.toFixed(2)}%);${x.v < 0 ? `right:${(100 - sif).toFixed(2)}%` : `left:${sif.toFixed(2)}%`}"></i>` : ''}${mn < 0 ? `<em style="left:${sif.toFixed(2)}%"></em>` : ''}</span>${x.alt ? `<small>${x.alt}</small>` : ''}</a></li>`; }).join('')}</ul>`;
  }
  const hesapKutu = (L, url) => ({ html: () => { const l = L(); return l.length ? `<p class="gb-top"><strong>${lira(top(l))}</strong><span>${fmtDate(bit)} itibarıyla, TL karşılığı</span></p>${cubuklar(l.map((k) => ({ ad: k.ad, v: k.tl, yaz: lira(k.tl), alt: k.para === 'TRY' ? '' : para(k.b, k.para), ip: `${k.ad}: ${para(k.b, k.para)}`, url: `${url}?hesap=${encodeURIComponent(k.kod)}` })))}` : bosluk('Tanımlı hesap yok', false); }, tb: () => tabloHtml([['Hesap'], ['Bakiye', 1], ['TL Karşılığı', 1]], L().map((k) => [esc(k.ad), para(k.b, k.para), money(k.tl)])) });
  const cariKutu = (alis) => ({ html: () => { const t = cariler(alis), l = t.slice(0, 10); return l.length ? cubuklar(l.map((c) => ({ ad: c.ad, v: c.tl, yaz: lira(c.tl), ip: `${c.ad}: ${money(c.tl)}, ${c.n} fatura`, url: `cari-ekstre.html?cari=${encodeURIComponent(c.kod)}` }))) + (t.length > 10 ? `<p class="gb-dip">Diğer ${t.length - 10} cari: ${lira(top(t.slice(10)))}</p>` : '') : bosluk(`Bu aralıkta ${alis ? 'alış' : 'satış'} faturası yok`); }, tb: () => tabloHtml([['Cari'], ['Fatura', 1], ['Tutar', 1]], cariler(alis).slice(0, 10).map((c) => [esc(c.ad), c.n, money(c.tl)])) });

  function trendSvg(el) {
    const K = kovalar(), w = Math.max(200, el.clientWidth), h = 236, sol = 58, alt = 26, ust = 10, mx = Math.max(...K.map((k) => Math.max(k.s, k.t)), 1), ham = mx / 4, us = 10 ** Math.floor(Math.log10(ham)), ad = [1, 2, 2.5, 5, 10].find((x) => x * us >= ham) * us, tv = Math.ceil(mx / ad) * ad, y = (v) => ust + (h - alt - ust) * (1 - v / tv), bw = (w - sol) / K.length, c = Math.min(24, Math.max(4, (bw * 0.6 - 2) / 2)), atla = Math.ceil(K.length / Math.max(1, Math.floor((w - sol) / 82)));
    const kol = (x, v, r) => { if (!v) return ''; const t = Math.min(y(v), h - alt - 2), H = h - alt - t, q = Math.min(4, H, c / 2); return `<path fill="${r}" d="M${x} ${h - alt}V${t + q}q0 ${-q} ${q} ${-q}h${c - 2 * q}q${q} 0 ${q} ${q}V${h - alt}z"/>`; };
    let g = ''; for (let v = 0; v <= tv + 1e-6; v += ad) g += `<line x1="${sol}" x2="${w}" y1="${y(v)}" y2="${y(v)}" stroke="${v ? '#E4E7EC' : '#98A2B3'}"/><text x="${sol - 8}" y="${y(v) + 4}" text-anchor="end">${kisa(v)}</text>`;
    el.innerHTML = `<svg width="${w}" height="${h}" role="img" aria-label="Satış ve alış tutarları">${g}${K.map((k, i) => { const m = sol + bw * (i + 0.5); return `${kol(m - c - 1, k.s, DRENK)}${kol(m + 1, k.t, ARENK)}${i % atla ? '' : `<text x="${m}" y="${h - 8}" text-anchor="middle">${k.ad}</text>`}<rect class="gb-vur" data-i="${i}" x="${sol + bw * i}" y="0" width="${bw}" height="${h - alt}" tabindex="0" role="img" aria-label="${k.ad}: satış ${lira(k.s)}, alış ${lira(k.t)}"/>`; }).join('')}</svg><div class="gb-ip" hidden></div>`;
    const ip = el.querySelector('.gb-ip'), gos = (e) => { const r = e.target.closest('.gb-vur'); if (!r) return; const k = K[+r.dataset.i], m = sol + bw * (+r.dataset.i + 0.5); ip.innerHTML = `<b>${k.ad}</b><span><i style="background:${DRENK}"></i>Satış<strong>${money(k.s)}</strong></span><span><i style="background:${ARENK}"></i>Alış<strong>${money(k.t)}</strong></span>`; ip.hidden = false; ip.style.left = `${Math.max(0, Math.min(w - ip.offsetWidth, m - ip.offsetWidth / 2))}px`; };
    el.onpointermove = gos; el.onfocusin = gos; el.onpointerleave = () => { ip.hidden = true; }; el.onfocusout = () => { ip.hidden = true; };
  }

  /* ---------- Göstergeler ---------- */
  const satisVar = () => fatlar(bas, bit).length;
  const G = {
    trend: { ad: 'Satış ve Alış', kat: 'SATIS', acik: 'Seçili aralıktaki faturalar', url: 'rapor-fatura.html', html: () => (satisVar() ? `<div class="gb-lej"><span><i style="background:${DRENK}"></i>Satış</span><span><i style="background:${ARENK}"></i>Alış</span></div><div class="gb-gr" data-trend></div>` : bosluk('Bu aralıkta fatura yok')), tb: () => tabloHtml([['Dönem'], ['Satış', 1], ['Alış', 1]], kovalar().map((k) => [k.ad, money(k.s), money(k.t)])) },
    isler: { ad: 'Bekleyen İşler', kat: 'SATIS', acik: 'Bugün ilgilenmeniz gerekenler', html: isler },
    kasa: { ad: 'Kasa Bakiye', kat: 'FINANS', acik: 'Kasaların bakiyesi', url: 'kasa-bakiye.html', ...hesapKutu(() => hesapB(() => N.KASA).sort((a, b) => b.tl - a.tl), 'kasa-ekstre.html') },
    banka: { ad: 'Banka Bakiye', kat: 'FINANS', acik: 'Banka hesaplarının bakiyesi', url: 'banka-bakiye.html', ...hesapKutu(() => hesapB(() => N.BANKA).sort((a, b) => b.tl - a.tl), 'banka-ekstre.html') },
    cek: { ad: 'Çek ve Senet Takvimi', kat: 'FINANS', acik: 'Vadesi en yakın 6 çek/senet', url: 'cek-senet-izleme.html', html: cekler },
    musteri: { ad: 'İlk 10 Müşteri', kat: 'SATIS', acik: 'Satış faturası tutarına göre', url: 'rapor-fatura.html', ...cariKutu(false) },
    tedarikci: { ad: 'İlk 10 Tedarikçi', kat: 'SATIS', acik: 'Alış faturası tutarına göre', url: 'rapor-fatura.html', ...cariKutu(true) },
  };
  function isler() {
    const sip = SP.load(), t = today(), st2 = {}; S.durum('ZDTEST').forEach((r) => { st2[r.code] = (st2[r.code] || 0) + (r.qty ?? r.miktar ?? S.mevcut(r.code, r.depot)); });
    const L = [
      [T.gorCek(N.CEK).filter((c) => N.cek.sonPoz(c).kod === 'KRS').length, 'karşılıksız çek', 'cek-senet-izleme.html', 1], [sip.filter((r) => r.durum === 'Açık' && r.teslim && r.teslim < t).length, 'teslimi geciken satış siparişi', 'satis-siparis.html', 1],
      [S.KART.filter((k) => k.aktif !== false && k.emniyet && E.DEPOLAR.reduce((s, d) => s + S.mevcut(k.v, d.v), 0) < k.emniyet).length, 'ürün emniyet stoğunun altında', 'stok-izleme.html', 1], [sip.filter((r) => r.durum === 'Açık').length, 'sevk bekleyen satış siparişi', 'satis-siparis.html'],
      [I.load().filter((r) => r.durum === 'İrsaliye').length, 'faturalanmamış irsaliye', 'toplu-fatura.html'], [F.load().filter((r) => r.durum === 'Taslak').length, 'taslak fatura', 'fatura.html'], [window.SATISTEKLIF.load().filter((r) => r.durum === 'Açık').length, 'yanıt bekleyen teklif', 'satis-teklif.html'],
    ].filter((x) => x[0] && acikMi(x[2]));
    return L.length ? `<ul class="gb-is">${L.map(([n, ad, u, uy]) => `<li><a href="${u}"><b class="${uy ? 'is-uyari' : ''}">${n}</b><span>${ad}</span>${ic('chevron-right')}</a></li>`).join('')}</ul>` : bosluk('Bekleyen iş yok', false);
  }
  function cekler() {
    const L = T.gorCek(N.CEK).filter((c) => c.vade && ['PRT', 'BNK', 'TEM', 'VRL'].includes(N.cek.sonPoz(c).kod)).sort((a, b) => a.vade.localeCompare(b.vade)).slice(0, 6);
    return L.length ? `<ul class="gb-cek">${L.map((c) => { const g = fark(today(), c.vade), od = c.keside === 'Firma'; return `<li><span class="gb-trh"><b>${+c.vade.slice(8)}</b>${AY[+c.vade.slice(5, 7) - 1]}</span><span><b>${esc(c.no)}</b><small>${od ? 'Ödenecek' : 'Tahsil edilecek'} ${c.tur.toLocaleLowerCase('tr-TR')} · ${g < 0 ? `${-g} gün geçti` : g ? `${g} gün kaldı` : 'bugün'}</small></span><strong>${od ? '−' : ''}${para(c.tutar, c.para)}</strong></li>`; }).join('')}</ul>` : bosluk('Vadesi beklenen çek ya da senet yok', false);
  }

  /* ---------- Sayfa ---------- */
  $('#page').innerHTML = `<div class="page-head"><div class="page-head__title"><div><h1>Genel Bakış</h1><p id="gbAlt"></p></div></div><div class="page-head__actions" id="gbUst"></div></div>
    <div class="gb-suz" role="group" aria-label="Süzgeçler"><div class="gb-seg" role="group" aria-label="Tarih aralığı">${ARALIK.map(([k, a]) => `<button type="button" data-ar="${k}">${a}</button>`).join('')}</div>
      <div class="gb-tar"><input class="input" type="date" id="gbBas" aria-label="Başlangıç tarihi"><span>–</span><input class="input" type="date" id="gbBit" aria-label="Bitiş tarihi"></div>
      <div class="select gb-kat"><select id="gbKat" aria-label="Kategori"><option value="">Tüm kategoriler</option>${T.load('portletKat').filter((k) => k.aktif !== false).map((k) => `<option value="${esc(k.kod)}">${esc(k.ad)}</option>`).join('')}</select></div></div>
    <div id="gbOzet" class="gb-ozet"></div><div id="gbIzgara" class="gb-izgara"></div><p class="gb-dip">Tutarlar KDV dahil ve TL karşılığıdır. Taslak ve iptal faturalar sayılmaz.</p>
    <dialog class="gb-buyuk" id="gbBuyuk" aria-labelledby="gbBuyukAd"><header><h2 id="gbBuyukAd"></h2><button class="btn btn--icon btn--sm" type="button" data-kapat aria-label="Kapat">${ic('x')}</button></header><div class="gb-ic"></div></dialog>`;

  function ozet() {
    const n = fark(bas, bit) + 1, S1 = fatlar(bas, bit).filter((r) => !r.alis), s = top(S1), o = top(fatlar(gun(bas, -n), gun(bas, -1)).filter((r) => !r.alis)), d = o ? Math.round((s / o - 1) * 100) : null, v = acikVade(), k = top(hesapB(() => N.KASA)), b = top(hesapB(() => N.BANKA));
    const K = [['Satış', s, S1.length ? `${S1.length} fatura${d === null ? '' : `, önceki ${n} güne göre %${tam.format(Math.abs(d))} ${d < 0 ? 'az' : 'fazla'}`}` : 'Bu aralıkta satış yok', 'rapor-fatura.html', 'SATIS'], ['Kasa', k, `${fmtDate(bit)} bakiyesi`, 'kasa-bakiye.html', 'FINANS'], ['Banka', b, `${fmtDate(bit)} bakiyesi`, 'banka-bakiye.html', 'FINANS'], ['Vadesi geçen alacak', v.tl, v.n ? `${v.n} belge, bugün itibarıyla` : 'Geciken alacak yok', 'cari-vade.html', 'FINANS', v.n]].filter((x) => !st.kat || x[4] === st.kat);
    $('#gbOzet').innerHTML = K.filter((x) => acikMi(x[3])).map(([a, t, alt, u, , uy]) => `<a class="card gb-kart" href="${u}"><span>${a}</span><strong class="${t < 0 ? 'is-eksi' : ''}">${lira(t)}</strong><small>${uy ? ic('alert') : ''}${alt}</small></a>`).join('');
  }
  // Yetki profilinde kapalı ekranların rakamları burada da görünmez
  const acikMi = (u) => !u || !window.YETKI || window.YETKI.sayfa(u) !== 'Yok', G_acik = (id) => G[id] && acikMi(G[id].url);
  const gorunen = () => st.yer.filter((x) => G_acik(x.id) && (!st.kat || G[x.id].kat === st.kat));
  const govde = (id) => (tablo.has(id) && G[id].tb ? G[id].tb() : G[id].html()), sonra = (kok) => $$('[data-trend]', kok).forEach(trendSvg);
  function izgara() {
    const L = gorunen();
    $('#gbIzgara').classList.toggle('is-duzen', duzen);
    $('#gbIzgara').innerHTML = L.length ? L.map((x, i) => { const g = G[x.id], c = (a, ik, ad, off) => `<button class="btn btn--sm${a === 'en' ? '' : ' btn--icon'}" type="button" data-k="${a}" title="${ad}" aria-label="${g.ad}: ${ad}"${off ? ' disabled' : ''}>${ik}</button>`;
      return `<section class="card gb-kutu${x.en === 2 ? ' is-genis' : ''}" data-id="${x.id}"${duzen ? ' draggable="true"' : ''} aria-label="${g.ad}"><header><div><h2>${g.ad}</h2><p>${g.acik}</p></div><div class="gb-arac">${duzen ? c('once', '‹', 'Öne al', !i) + c('sonra', '›', 'Geriye al', i === L.length - 1) + c('en', x.en === 2 ? 'Daralt' : 'Genişlet', x.en === 2 ? 'Daralt' : 'Genişlet') + c('kaldir', ic('x'), 'Kaldır') : `${g.tb ? c('tablo', ic(tablo.has(x.id) ? 'chart' : 'list'), tablo.has(x.id) ? 'Grafik olarak göster' : 'Tablo olarak göster') : ''}${c('buyut', ic('expand'), 'Büyüt')}${g.url ? `<a class="btn btn--icon btn--sm" href="${g.url}" title="Raporu aç" aria-label="${g.ad}: raporu aç">${ic('chevron-right')}</a>` : ''}`}</div></header><div class="gb-ic">${govde(x.id)}</div></section>`; }).join('') : `<section class="card gb-kutu is-genis">${bosluk(st.yer.length ? 'Bu kategoride gösterge yok' : 'Gösterge eklenmedi', false)}</section>`;
    // Son satırda boşluk kalırsa son kutu genişler (düzenleme dışında)
    if (!duzen && L.length) { let k = 0; L.forEach((x) => { const e = x.en === 2 ? 2 : 1; k = k + e > 3 ? e : (k + e) % 3 || 3; if (k === 3) k = 0; }); const son = $('#gbIzgara').lastElementChild; if (k) son.style.setProperty('--gb-son', String(3 - k + (L[L.length - 1].en === 2 ? 2 : 1))); }
    sonra($('#gbIzgara'));
  }
  function ust() {
    const E2 = Object.keys(G).filter((k) => G_acik(k) && !st.yer.some((x) => x.id === k));
    $('#gbUst').innerHTML = duzen ? `<a class="btn" href="portlet.html">Gösterge tanımları</a><button class="btn" type="button" data-u="vars">Varsayılana dön</button><div class="dropdown"><button class="btn" type="button" data-dropdown aria-haspopup="menu" aria-expanded="false"${E2.length ? '' : ' disabled title="Bütün göstergeler ekli"'}>${ic('plus', '')}Gösterge ekle</button><div class="menu menu--right" role="menu">${E2.map((k) => `<button role="menuitem" type="button" data-ekle="${k}">${G[k].ad}</button>`).join('')}</div></div><button class="btn btn--primary" type="button" data-u="bitti">${ic('check', '')}Bitti</button>` : `<button class="btn" type="button" data-u="yenile">${ic('refresh', '')}Yenile</button><button class="btn" type="button" data-u="duzen">${ic('columns', '')}Düzenle</button>`;
  }
  function ciz() {
    $('#gbBas').value = bas; $('#gbBit').value = bit; $('#gbBas').max = bit; $('#gbKat').value = st.kat; $$('[data-ar]').forEach((b) => { const on = b.dataset.ar === st.on; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
    $('#gbAlt').textContent = duzen ? 'Kutuları sürükleyerek sıralayın, genişletin ya da kaldırın.' : `${fmtDate(bas)}${bas === bit ? '' : ` – ${fmtDate(bit)}`} · saat ${new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })} itibarıyla`;
    ozet(); izgara(); ust();
  }
  const sec = (k) => { st.on = k; [bas, bit] = aralik(k); sakla(); ciz(); };
  $('#page').addEventListener('click', (e) => {
    const q = (s) => e.target.closest(s); let b;
    if ((b = q('[data-ar]'))) return sec(b.dataset.ar); if (q('[data-yil]')) { if ($('#gbBuyuk').open) $('#gbBuyuk').close(); return sec('yil'); } if (q('[data-kapat]')) return $('#gbBuyuk').close();
    if ((b = q('[data-ekle]'))) { st.yer.push({ id: b.dataset.ekle, en: b.dataset.ekle === 'trend' ? 2 : 1 }); sakla(); ciz(); const y = $(`.gb-kutu[data-id="${b.dataset.ekle}"]`); if (y) y.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    if ((b = q('[data-u]'))) { const u = b.dataset.u; if (u === 'yenile') { ciz(); toast('Göstergeler yenilendi', 'success'); } else if (u === 'vars') { st.yer = VARS.map((x) => ({ ...x })); sakla(); ciz(); toast('Varsayılan yerleşime dönüldü'); } else { duzen = u === 'duzen'; ciz(); const y = $(`[data-u="${duzen ? 'bitti' : 'duzen'}"]`); y.focus(); } return; }
    if (!(b = q('[data-k]'))) return; const id = b.closest('.gb-kutu').dataset.id, i = st.yer.findIndex((x) => x.id === id), V = gorunen(), vi = V.findIndex((x) => x.id === id), k = b.dataset.k;
    if (k === 'tablo') { tablo.has(id) ? tablo.delete(id) : tablo.add(id); izgara(); $(`.gb-kutu[data-id="${id}"] [data-k="tablo"]`).focus(); return; }
    if (k === 'buyut') { const d = $('#gbBuyuk'); $('#gbBuyukAd').textContent = G[id].ad; d.showModal(); $('.gb-ic', d).innerHTML = govde(id); return sonra(d); }
    if (k === 'en') st.yer[i].en = st.yer[i].en === 2 ? 1 : 2; else if (k === 'kaldir') st.yer.splice(i, 1); else { const h = st.yer.indexOf(V[vi + (k === 'once' ? -1 : 1)]); [st.yer[i], st.yer[h]] = [st.yer[h], st.yer[i]]; }
    sakla(); izgara(); ust(); const y = $(`.gb-kutu[data-id="${id}"] [data-k="${k}"]:not(:disabled)`); if (y) y.focus();
  });
  // Düzenlemede kutular içindeki bağlantılar çalışmaz
  $('#gbIzgara').addEventListener('click', (e) => { if (duzen && e.target.closest('.gb-ic a')) e.preventDefault(); });
  $('#gbBuyuk').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
  $('#gbKat').addEventListener('change', (e) => { st.kat = e.target.value; sakla(); ciz(); });
  ['gbBas', 'gbBit'].forEach((k) => $('#' + k).addEventListener('change', () => { let a = $('#gbBas').value, b = $('#gbBit').value; if (!a || !b) return; if (a > b) [a, b] = [b, a]; [bas, bit] = [a, b]; st.on = ''; sakla(); ciz(); }));
  let sur = null; const IZ = $('#gbIzgara');
  IZ.addEventListener('dragstart', (e) => { sur = e.target.closest('.gb-kutu'); if (!sur || !duzen) return; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', sur.dataset.id); setTimeout(() => sur && sur.classList.add('is-sur')); });
  IZ.addEventListener('dragover', (e) => { if (!sur) return; e.preventDefault(); const h = e.target.closest('.gb-kutu'); $$('.is-hedef').forEach((x) => x.classList.remove('is-hedef')); if (h && h !== sur) h.classList.add('is-hedef'); });
  IZ.addEventListener('drop', (e) => { if (!sur) return; e.preventDefault(); const h = e.target.closest('.gb-kutu'); if (h && h !== sur) { const a = st.yer.findIndex((x) => x.id === sur.dataset.id), b = st.yer.findIndex((x) => x.id === h.dataset.id), [x] = st.yer.splice(a, 1); st.yer.splice(b, 0, x); sakla(); } sur = null; izgara(); });
  IZ.addEventListener('dragend', () => { sur = null; $$('.is-sur, .is-hedef').forEach((x) => x.classList.remove('is-sur', 'is-hedef')); });
  let gen = 0; new ResizeObserver(() => { if (gen === IZ.clientWidth) return; gen = IZ.clientWidth; clearTimeout(zaman); zaman = setTimeout(() => sonra(IZ), 60); }).observe(IZ);
  // Portlet tanımındaki gibi belirli aralıkla kendini yeniler
  setInterval(() => { if (!duzen && !document.hidden && !$('#gbBuyuk').open) ciz(); }, 5 * 60000);
  O.shell(); ciz();
})();
