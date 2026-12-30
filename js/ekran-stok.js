/* =========================================================
   girus · Stok Yönetimi ekranları (motor: js/ekran.js, veri: js/stok-data.js)
   Fişler listeden ayrılmadan yan panelde girilir. Çıkışta stok eksiye
   düşecekse satır kırmızı olur ve kayıt ikinci bir onay ister.
   ========================================================= */
(() => {
  const O = window.ORTAK, E = window.EBELGE, S = window.STOK, X = window.EKRAN;
  const { $, $$, esc, toast, today, fmt2, fmtDate, round2, parseNum, ic, lkCell } = O;
  const { ISY, TARIH, arada, yilBasi, rapor } = window.EORTAK;
  const depoAd = (d) => (E.DEPOLAR.find((x) => x.v === d) || { n: d }).n, sirali = (l) => l.sort((a, b) => b.tarih.localeCompare(a.tarih) || b.id - a.id);
  const DEPO = { k: 'depo', ad: 'Depo', t: 'sec', ops: [{ v: '', n: 'Tümü' }, ...E.DEPOLAR], on: true }, STK = { k: 'stok', ad: 'Stok', t: 'lk', ops: () => S.KART };
  const adet = (l) => l.reduce((s, x) => s + x.qty, 0), tutar = (l) => round2(l.reduce((s, x) => s + x.qty * x.price, 0));
  const uy = (r, f) => r.isyeri === f.isy && arada(r.tarih, f.tarih) && (!f.depo || r.depo === f.depo || r.depo2 === f.depo);
  const KAL = [{ k: 'code', ad: 'Stok Kodu', w: 160 }, { k: 'name', ad: 'Stok Adı', w: 280 }, { k: 'qty', ad: 'Miktar', w: 100, t: 'num' }, { k: 'unit', ad: 'Birim', w: 80 }, { k: 'price', ad: 'Birim Maliyet', w: 120, t: 'para' }, { k: 'top', ad: 'Tutar', w: 130, t: 'para' }];
  const satir = (l) => l.map((x) => ({ ...x, name: S.kart(x.code).n, unit: S.kart(x.code).unit, top: round2(x.qty * x.price) }));
  const YON = { Giriş: 'green', Çıkış: 'amber', Transfer: 'blue' }, yonR = (r) => `<span class="rep-badge rep-badge--${YON[r.yon]}">${r.yon}</span>`;

  /* ---------- Fiş paneli ----------
     o: { baslik, alt, onay, alan: [{ k, ad, t: 'sec|tarih|metin|sayi', ops, val, req, genis, gor: (v) => bool }],
          tablo: [{ k, ad, not, yon: 'Çıkış|Giriş', depo: 'alan adı', fiyat, lines, sabit: (v) => satırlar }], haric, kaydet: (v, L) => void } */
  function fis(ctx, o) {
    const V = Object.fromEntries(o.alan.map((a) => [a.k, a.val ?? (a.ops ? a.ops[0].v ?? a.ops[0] : '')])), L = {}; let onayli = false;
    const bos = () => ({ code: '', qty: '', price: '' });
    o.tablo.forEach((t) => { L[t.k] = t.sabit ? [] : [...(t.lines || []).map((x) => ({ ...x })), bos()]; });
    const gorunen = () => o.alan.filter((a) => !a.gor || a.gor(V)), T = (k) => o.tablo.find((t) => t.k === k), yon = (t) => (typeof t.yon === 'function' ? t.yon(V) : t.yon), fiyatli = (t) => (typeof t.fiyat === 'function' ? t.fiyat(V) : t.fiyat);
    const inp = (a) => (a.t === 'sw' ? `<label class="switch"><input type="checkbox" id="fs_${a.k}" data-fs="${a.k}"${V[a.k] ? ' checked' : ''}><span class="switch__track" aria-hidden="true"></span><span>${esc(a.ad)}</span></label>` : a.t === 'sec' ? `<div class="select"><select id="fs_${a.k}" data-fs="${a.k}">${a.ops.map((x) => `<option value="${esc(x.v ?? x)}"${(x.v ?? x) === V[a.k] ? ' selected' : ''}>${esc(x.n ?? x)}</option>`).join('')}</select></div>` : `<input class="input${a.t === 'sayi' ? ' num' : ''}" id="fs_${a.k}" data-fs="${a.k}"${a.t === 'tarih' ? ` type="date" max="${today()}"` : ''}${a.t === 'sayi' ? ' inputmode="numeric"' : ''} value="${esc(V[a.k])}" autocomplete="off"${a.t === 'metin' ? ' maxlength="120"' : ''}>`);
    const alanlar = () => gorunen().map((a) => `<div class="ek-alan${a.genis ? ' ek-alan--genis' : ''}">${a.t === 'sw' ? '<span class="form__label" aria-hidden="true">&nbsp;</span>' : `<label class="form__label${a.req ? ' is-required' : ''}" for="fs_${a.k}">${esc(a.ad)}</label>`}${inp(a)}</div>`).join('');
    const mevcut = (t, l) => (l.code ? S.mevcut(l.code, V[t.depo], '', o.haric || null) : null);
    const eksi = (t, l) => yon(t) === 'Çıkış' && l.code && parseNum(l.qty) > mevcut(t, l);
    const mev = (t, l) => { const m = mevcut(t, l); return m === null ? '' : eksi(t, l) ? `<span class="fis-eksi" title="Yetersiz stok">${fmt2.format(m)}</span>` : fmt2.format(m); };
    const tab = (t) => {
      if (t.sabit) L[t.k] = t.sabit(V);
      const K = [{ k: 'code', ad: 'Stok', w: 190, duzen: t.sabit ? (l) => esc(l.code) : (l, i) => lkCell('fis:' + t.k, i, l.code, 'Stok kodu') }, { k: 'ad', ad: 'Stok Adı', w: 250, duzen: (l) => esc(l.code ? S.kart(l.code).n : '') }, { k: 'mev', ad: `Mevcut · ${V[t.depo]}`, w: 120, t: 'num', duzen: (l, i) => `<span data-mev="${t.k}:${i}">${mev(t, l)}</span>` },
        { k: 'qty', ad: 'Miktar', w: 110, t: 'num', duzen: t.sabit && !(t.degisir && t.degisir()) ? (l) => fmt2.format(l.qty) : (l, i) => `<input class="input num" data-m="${t.k}:${i}:qty" value="${esc(l.qty)}" inputmode="decimal" autocomplete="off" aria-label="Miktar">` }, { k: 'birim', ad: 'Birim', w: 70, duzen: (l) => esc(l.code ? S.kart(l.code).unit : '') },
        ...(fiyatli(t) ? [{ k: 'price', ad: 'Birim Maliyet', w: 120, t: 'num', duzen: (l, i) => `<input class="input num" data-m="${t.k}:${i}:price" value="${esc(l.price)}" inputmode="decimal" autocomplete="off" aria-label="Birim maliyet">` }] : []), ...(t.sabit ? [] : [{ k: 'x', ad: '', w: 48, duzen: (l, i) => (L[t.k].length > 1 && l.code ? `<button class="btn btn--icon btn--sm" type="button" data-sil="${t.k}:${i}" aria-label="Satırı sil" title="Satırı sil">${ic('trash')}</button>` : '') }])];
      return `<div class="fis-bas"><h3>${esc(t.ad)}</h3>${t.not ? `<small>${esc(typeof t.not === 'function' ? t.not(V) : t.not)}</small>` : ''}</div>${ctx.tablo(K, L[t.k])}`;
    };
    const dolu = (k) => L[k].filter((l) => l.code), eksikler = () => o.tablo.flatMap((t) => dolu(t.k).filter((l) => eksi(t, l)).map((l) => S.kart(l.code).n));
    const ciz = (el) => { el.querySelector('#fsAlan').innerHTML = alanlar(); tablolar(el); };
    const tablolar = (el) => { el.querySelector('#fsTab').innerHTML = o.tablo.map(tab).join(''); esitle(el); ozet(el); };
    // Giriş miktarı çıkışla aynı istenirse satır satır eşitlenir
    const esitle = (el) => { if (!o.esit || !o.esit(V)) return; L.giren.forEach((l, i) => { if (!l.code || !L.cikan[i]) return; l.qty = L.cikan[i].qty; const q = el.querySelector(`[data-m="giren:${i}:qty"]`); if (q) q.value = l.qty; }); };
    const ozet = (el) => { const x = dolu(o.tablo[0].k), n = x.reduce((s, l) => s + parseNum(l.qty), 0); el.querySelector('#fsOzet').innerHTML = x.length ? `<b>${x.length}</b> stok · toplam <b>${fmt2.format(n)}</b>` : ''; onayli = false; el.querySelector('#fsUyari').hidden = true; const b = el.querySelector('[data-cis=kaydet] span'); if (b) b.textContent = o.onay || 'Kaydet'; };
    ctx.cekmece({
      baslik: o.baslik, alt: o.alt, genis: true, html: '<div class="fis-alan" id="fsAlan"></div><div id="fsTab"></div><p class="fis-ozet" id="fsOzet"></p><div class="fis-uyari" id="fsUyari" role="alert" hidden></div>',
      dugme: [{ id: 'kaydet', ad: o.onay || 'Kaydet', ikon: 'save', cls: 'btn--primary' }], ops: Object.fromEntries(o.tablo.map((t) => ['fis:' + t.k, () => S.SECIM.map((k) => ({ v: k.v, n: `${k.n} · ${V[t.depo]}: ${fmt2.format(S.mevcut(k.v, V[t.depo], '', o.haric || null))}` }))])),
      sec(i, x) {
        const k = i.dataset.lk.slice(4), n = +i.dataset.i, l = L[k][n], el = $('#ekCekmece'); if (!l) return;
        if (x && L[k].some((y, j) => j !== n && y.code === x.v)) { toast(`${x.v} zaten eklendi; miktarını değiştirin`, 'error'); l.code = ''; return tablolar(el); }
        l.code = x ? x.v : ''; if (x && !l.price) l.price = fmt2.format(S.maliyet(x.v)); if (x && n === L[k].length - 1) L[k].push(bos());
        tablolar(el); const q = el.querySelector(`[data-m="${k}:${n}:qty"]`); if (x && q) { q.focus(); q.select(); }
      },
      acildi(el) {
        ciz(el);
        el.addEventListener('change', (e) => { const a = e.target.dataset.fs; if (!a) return; V[a] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; if (e.target.type === 'checkbox') return esitle(el); if (e.target.tagName !== 'SELECT') return; const id = e.target.id; ciz(el); el.querySelector('#' + id).focus(); });
        el.addEventListener('input', (e) => {
          const a = e.target.dataset.fs; if (a && e.target.type === 'checkbox') return; if (a && e.target.tagName !== 'SELECT') { V[a] = e.target.value; if (o.alan.find((x) => x.k === a).t === 'sayi') tablolar(el); return; }
          const m = e.target.dataset.m; if (!m) return; const [k, i, f] = m.split(':'), l = L[k][+i]; l[f] = e.target.value; el.querySelector(`[data-mev="${k}:${i}"]`).innerHTML = mev(T(k), l); if (k === 'cikan') esitle(el); ozet(el);
        });
        el.addEventListener('click', (e) => { const b = e.target.closest('[data-sil]'); if (b) { const [k, i] = b.dataset.sil.split(':'); L[k].splice(+i, 1); tablolar(el); } });
        // Enter: sonraki satıra geç
        el.addEventListener('keydown', (e) => { const m = e.key === 'Enter' && e.target.dataset.m; if (!m) return; e.preventDefault(); const [k, i] = m.split(':'), n = el.querySelector(`[data-lk="fis:${k}"][data-i="${+i + 1}"]`); if (n) n.focus(); });
        const ilk = el.querySelector('[data-lk]'); if (ilk) ilk.focus();
      },
      islem: { kaydet(el) {
        const hata = (s, m) => { const x = el.querySelector(s); if (x) { x.classList.add('is-invalid'); x.focus(); } toast(m, 'error'); };
        for (const a of gorunen()) { if (a.req && !String(V[a.k]).trim()) return hata('#fs_' + a.k, `${a.ad} boş olamaz`); if (a.t === 'tarih' && V[a.k] > today()) return hata('#fs_' + a.k, 'Tarih bugünden sonra olamaz'); if (a.t === 'sayi' && !(Number.isInteger(parseNum(V[a.k])) && parseNum(V[a.k]) > 0)) return hata('#fs_' + a.k, `${a.ad} sıfırdan büyük tam sayı olmalı`); }
        const h = o.kontrol && o.kontrol(V); if (h) return toast(h, 'error');
        for (const t of o.tablo) { if (!dolu(t.k).length) return hata(`[data-lk="fis:${t.k}"]`, `${t.ad}: en az bir stok ekleyin`); const i = L[t.k].findIndex((l) => l.code && !(parseNum(l.qty) > 0)); if (i >= 0) return hata(`[data-m="${t.k}:${i}:qty"]`, `${i + 1}. satırda miktar girin`); if (fiyatli(t)) { const j = L[t.k].findIndex((l) => l.code && !(parseNum(l.price) > 0)); if (j >= 0) return hata(`[data-m="${t.k}:${j}:price"]`, `${j + 1}. satırda birim maliyet girin`); } }
        const tk = window.TANIM.tarihKural('Stok', V.tarih); if (tk) return hata('#fs_tarih', tk);
        const kl = S.kilit(); if (kl && V.tarih <= kl) return hata('#fs_tarih', `${fmtDate(kl)} ve öncesi maliyet için kilitli`);
        const yasak = o.tablo.flatMap((t) => dolu(t.k).filter((l) => eksi(t, l) && S.negatif(l.code, V[t.depo]) === 'Engelle').map((l) => S.kart(l.code).n)); if (yasak.length) return toast(`Bu depoda eksiye izin yok: ${yasak.join(', ')}`, 'error');
        const ek = eksikler().filter(() => o.tablo.some((t) => dolu(t.k).some((l) => eksi(t, l) && S.negatif(l.code, V[t.depo]) === 'Uyar')));
        if (ek.length && !onayli) { onayli = true; const u = el.querySelector('#fsUyari'); u.innerHTML = `${ic('alert', '')}<span><b>Stok eksiye düşecek:</b> ${esc(ek.join(', '))}. Miktarı azaltın ya da yine de kaydedin.</span>`; u.hidden = false; u.scrollIntoView({ block: 'nearest' }); el.querySelector('[data-cis=kaydet] span').textContent = 'Yine de kaydet'; return; }
        const Y = Object.fromEntries(o.tablo.map((t) => [t.k, dolu(t.k).map((l) => ({ code: l.code, qty: parseNum(l.qty), price: fiyatli(t) ? parseNum(l.price) : S.maliyet(l.code) }))]));
        ctx.kapat(); o.kaydet(V, Y);
      } },
    });
  }
  const duzen = (l) => l.map((x) => ({ code: x.code, qty: fmt2.format(x.qty).replace(/,00$/, ''), price: fmt2.format(x.price) }));
  // Kaydettikten sonra: listeyi yenile, kaydı göster
  function bitir(ctx, r, yeni) {
    S.fisYaz(r); ctx.yenile(); if (!ctx.shown.some((x) => x.id === r.id)) { ctx.yaz(ctx.varsayilan()); ctx.sekmeAc(''); }
    const tr = $(`#ekTablo tr[data-r^="${r.id}#"]`); if (tr) tr.classList.add('is-yeni'); toast(`${r.no} ${yeni ? 'kaydedildi' : 'güncellendi'}; stok miktarları değişti`, 'success');
  }
  // Silme: geri alınınca stok eksiye düşüyorsa önceden söyler
  async function sil(ctx) {
    const r = ctx.cur, m = new Map(); S.hareketler().filter((h) => h.belgeId === r.id && h.no === r.no).forEach((h) => { const k = `${h.code}|${h.depot}`; m.set(k, (m.get(k) || 0) + (h.yon === 'Giriş' ? -h.qty : h.qty)); });
    const e = S.eksiler(m).map(([c, d]) => `${S.kart(c).n} · ${depoAd(d)} eksiye düşer`);
    if (!(await ctx.sor({ baslik: `${r.no} silinsin mi?`, metin: r.tur === 'sayim' ? 'Sayım kaydı silinir; stok miktarları değişmez.' : 'Fişin stok etkisi geri alınır. Bu işlem geri alınamaz.', liste: e, onay: 'Sil', ikon: 'trash', cls: 'btn--danger' }))) return;
    S.fisSil(r.id); ctx.yenile(); toast(`${r.no} silindi`, 'success');
  }
  const dugme = (yeni, uygun) => [{ id: 'yeni', ad: yeni, ikon: 'plus', cls: 'btn--primary' }, { id: 'sil', ad: 'Sil', ikon: 'trash', tek: true, panelde: true, uygun }, { id: 'kopya', ad: 'Kopyala', ikon: 'copy', tek: true, kisa: true }, { id: 'duzelt', ad: 'Düzelt', ikon: 'duzelt', tek: true, uygun }];
  const TAR = (r) => ({ k: 'tarih', ad: 'Belge Tarihi', t: 'tarih', val: r ? r.tarih : today(), req: true }), ACK = (r) => ({ k: 'acik', ad: 'Açıklama', t: 'metin', val: r ? r.acik : '', genis: true });
  const hepsi = (tur) => S.fisler(tur), N = window.FINANS, bosO = (l, ad = 'Yok') => [{ v: '', n: ad }, ...l], PRM = (k) => window.TANIM && window.TANIM.param && window.TANIM.param(k);
  const KMA = (r) => ({ k: 'km', ad: 'Kâr merkezi', t: 'sec', ops: bosO((N && N.KM) || []), val: r ? r.km || '' : '' }), kmAd = (v) => (((N && N.KM) || []).find((x) => x.v === v) || { n: v || '' }).n;

  /* ---------- Stok Hareket ---------- */
  function hareketForm(ctx, r, kopya) {
    const h = (v) => S.HAREKET.find((x) => x.v === v.hareket).yon;
    fis(ctx, { baslik: r && !kopya ? `${r.no} · düzelt` : 'Yeni stok hareketi', alt: 'Giriş, çıkış ya da depolar arası transfer', haric: r && !kopya ? r.id : null,
      alan: [{ k: 'hareket', ad: 'Hareket', t: 'sec', ops: S.HAREKET.map((x) => ({ v: x.v, n: x.yon === 'Transfer' ? x.n : `${x.yon} · ${x.n}` })), val: r ? r.hareket : 'STG-101' }, TAR(kopya ? null : r), { k: 'depo', ad: 'Depo', t: 'sec', ops: E.DEPOLAR, val: r ? r.depo : 'DP001' }, { k: 'depo2', ad: 'Hedef depo', t: 'sec', ops: E.DEPOLAR, val: r && r.depo2 ? r.depo2 : 'DP002', gor: (v) => h(v) === 'Transfer' }, { k: 'cari', ad: 'Cari', t: 'sec', ops: bosO(E.cariler()), val: r ? r.cari || '' : '', gor: (v) => h(v) !== 'Transfer' }, { ...KMA(r), gor: (v) => h(v) !== 'Transfer' }, ACK(r)],
      tablo: [{ k: 'lines', ad: 'Stoklar', depo: 'depo', yon: (v) => (h(v) === 'Giriş' ? 'Giriş' : 'Çıkış'), fiyat: (v) => h(v) === 'Giriş', lines: r ? duzen(r.lines) : [] }],
      kontrol: (v) => (h(v) === 'Transfer' && v.depo === v.depo2 ? 'Çıkış deposu ile hedef depo aynı olamaz' : ''),
      kaydet: (v, L) => { const x = { hareket: v.hareket, tarih: v.tarih, depo: v.depo, depo2: h(v) === 'Transfer' ? v.depo2 : '', cari: h(v) === 'Transfer' ? '' : v.cari, km: h(v) === 'Transfer' ? '' : v.km, acik: v.acik.trim(), lines: L.lines }; bitir(ctx, r && !kopya ? { ...hepsi().find((y) => y.id === r.id), ...x } : S.yeniFis('hareket', x), !r || kopya); } });
  }
  X.tanim('stok-hareket', () => { const elle = (r) => !r.sayimId; return {
    baslik: 'Stok Hareket', ikon: 'box', aciklama: 'Belgesiz stok girişi, sarf, fire ve depolar arası transferler.', araIpucu: 'Belge no, açıklama…',
    sekme: [{ id: '', ad: 'Tümü' }, { id: 'Giriş', ad: 'Giriş' }, { id: 'Çıkış', ad: 'Çıkış' }, { id: 'Transfer', ad: 'Transfer' }], alan: [ISY, TARIH(yilBasi), DEPO, STK],
    veri: (f, id) => sirali(hepsi('hareket').map((r) => ({ ...r, yon: S.yonOf(r) })).filter((r) => uy(r, f) && (!id || r.yon === id) && (!f.stok || r.lines.some((l) => l.code === f.stok)))).map((r) => ({ ...r, hareketAd: r.sayimId ? 'Sayım farkı' : S.HAREKET.find((h) => h.v === r.hareket).n, depolar: depoAd(r.depo) + (r.depo2 ? ` → ${depoAd(r.depo2)}` : ''), say: r.lines.length, adet: adet(r.lines), tutar: tutar(r.lines), cariAd: r.cari ? E.cariAd(r.cari) : '', kmA: kmAd(r.km) })),
    kolon: [{ k: 'tarih', ad: 'Belge Tarihi', w: 110, t: 'tarih' }, { k: 'no', ad: 'Belge No', w: 140 }, { k: 'yon', ad: 'Tür', w: 100, sec: true, html: yonR }, { k: 'hareketAd', ad: 'Hareket', w: 160, sec: true }, { k: 'depolar', ad: 'Depo', w: 190 }, { k: 'acik', ad: 'Açıklama', w: 180 }, { k: 'adet', ad: 'Miktar', w: 90, t: 'num' }, { k: 'tutar', ad: 'Maliyet Tutarı', w: 130, t: 'para' }, { k: 'say', ad: 'Kalem', w: 70, t: 'adet', gizli: true }, { k: 'cariAd', ad: 'Cari', w: 180, gizli: true }, { k: 'kmA', ad: 'Kâr Merkezi', w: 140, sec: true, gizli: true }],
    detay: { baslik: 'Stoklar', kolon: KAL, veri: (r) => satir(r.lines) }, dugme: dugme('Yeni Hareket', elle),
    islem: { yeni: (c) => hareketForm(c), duzelt: (c) => hareketForm(c, c.cur), kopya: (c) => hareketForm(c, c.cur, true), sil },
  }; });

  /* ---------- Stok Dönüştürme ---------- */
  function donusumForm(ctx, r, kopya) {
    fis(ctx, { baslik: r && !kopya ? `${r.no} · düzelt` : 'Yeni stok dönüştürme', alt: 'Çıkan stokların maliyeti giren stoklara dağıtılır', haric: r && !kopya ? r.id : null,
      alan: [TAR(kopya ? null : r), { k: 'depo', ad: 'Çıkış deposu', t: 'sec', ops: E.DEPOLAR, val: r ? r.depo : 'DP001' }, { k: 'depo2', ad: 'Giriş deposu', t: 'sec', ops: E.DEPOLAR, val: r ? r.depo2 : 'DP001' }, { k: 'neden', ad: 'İşlem nedeni', t: 'sec', ops: bosO(['Ürün değişikliği', 'Paket açma / birleştirme', 'Etiket / kod düzeltme', 'Hasarlı ürün ayırma'].map((v) => ({ v, n: v })), 'Seçilmedi'), val: r ? r.neden || '' : '' }, KMA(r), { k: 'ayni', ad: 'Giriş miktarı çıkışla aynı olsun', t: 'sw', val: r ? !!r.ayni : false }, ACK(r)], esit: (v) => v.ayni,
      tablo: [{ k: 'cikan', ad: 'Çıkan stoklar', depo: 'depo', yon: 'Çıkış', lines: r ? duzen(r.cikan) : [] }, { k: 'giren', ad: 'Giren stoklar', depo: 'depo2', yon: 'Giriş', lines: r ? duzen(r.giren) : [] }],
      kaydet: (v, L) => { const top = tutar(L.cikan), ag = tutar(L.giren) || 1, x = { ...v, acik: v.acik.trim(), cikan: L.cikan, giren: L.giren.map((l) => ({ ...l, price: round2((l.price * top) / ag) })) }; bitir(ctx, r && !kopya ? { ...hepsi().find((y) => y.id === r.id), ...x } : S.yeniFis('donusum', x), !r || kopya); } });
  }
  X.tanim('stok-donusturme', () => ({
    baslik: 'Stok Dönüştürme', ikon: 'refresh', aciklama: 'Bir stoku başka stoka çevirin; çıkan malın maliyeti girene geçer.', araIpucu: 'Belge no, stok…', alan: [ISY, TARIH(yilBasi), DEPO, { ...STK, k: 'cik', ad: 'Çıkan stok' }, { ...STK, k: 'gir', ad: 'Giren stok' }],
    veri: (f) => sirali(hepsi('donusum').filter((r) => uy(r, f) && (!f.cik || r.cikan.some((l) => l.code === f.cik)) && (!f.gir || r.giren.some((l) => l.code === f.gir)))).map((r) => { const m = (l) => l.map((x) => `${fmt2.format(x.qty).replace(/,00$/, '')} ${S.kart(x.code).n}`).join(', '); return { ...r, c: m(r.cikan), g: m(r.giren), tutar: tutar(r.cikan), depolar: r.depo === r.depo2 ? depoAd(r.depo) : `${depoAd(r.depo)} → ${depoAd(r.depo2)}` }; }),
    kolon: [{ k: 'tarih', ad: 'Belge Tarihi', w: 110, t: 'tarih' }, { k: 'no', ad: 'Belge No', w: 140 }, { k: 'c', ad: 'Çıkan', w: 200 }, { k: 'g', ad: 'Giren', w: 200 }, { k: 'depolar', ad: 'Depo', w: 150 }, { k: 'tutar', ad: 'Maliyet Tutarı', w: 130, t: 'para' }, { k: 'neden', ad: 'İşlem Nedeni', w: 170, sec: true, gizli: true }, { k: 'acik', ad: 'Açıklama', w: 200 }],
    detay: { baslik: 'Stoklar', kolon: [{ k: 'y', ad: 'Yön', w: 80, html: (r) => yonR({ yon: r.y }) }, ...KAL], veri: (r) => [...satir(r.cikan).map((x) => ({ ...x, y: 'Çıkış' })), ...satir(r.giren).map((x) => ({ ...x, y: 'Giriş' }))] }, dugme: dugme('Yeni Dönüştürme'),
    islem: { yeni: (c) => donusumForm(c), duzelt: (c) => donusumForm(c, c.cur), kopya: (c) => donusumForm(c, c.cur, true), sil },
  }));

  /* ---------- Stok Kit Hareket ---------- */
  function kitForm(ctx, r, kopya) {
    const hrc = r && !kopya ? r.id : null, K = (v) => S.KIT.find((k) => k.v === v.kit), kur = (v) => v.islem === 'Oluştur';
    fis(ctx, { baslik: hrc ? `${r.no} · düzelt` : 'Yeni kit hareketi', alt: 'Bileşenler kit tanımından otomatik gelir', haric: hrc,
      alan: [{ k: 'islem', ad: 'İşlem', t: 'sec', ops: [{ v: 'Oluştur', n: 'Kit oluştur' }, { v: 'Boz', n: 'Kit boz' }], val: r ? r.islem : 'Oluştur' }, { k: 'kit', ad: 'Kit', t: 'sec', ops: S.KIT.map((k) => ({ v: k.v, n: S.kart(k.v).n })), val: r ? r.kit : S.KIT[0].v }, { k: 'adet', ad: 'Kit adedi', t: 'sayi', val: r ? String(r.adet) : '1', req: true }, TAR(kopya ? null : r), { k: 'depo', ad: 'Bileşen deposu', t: 'sec', ops: E.DEPOLAR, val: r ? r.depo : 'DP001' }, { k: 'depo2', ad: 'Kit deposu', t: 'sec', ops: E.DEPOLAR, val: r ? r.depo2 : 'DP001' }, ACK(r)],
      tablo: [{ k: 'lines', ad: 'Bileşenler', degisir: () => PRM('stok.kit'), depo: 'depo', yon: (v) => (kur(v) ? 'Çıkış' : 'Giriş'), sabit: (v) => K(v).bilesen.map(([code, q]) => ({ code, qty: q * (parseNum(v.adet) || 0) })), not: (v) => (kur(v) ? `Bu depodaki bileşenlerle en fazla ${Math.max(0, Math.floor(Math.min(...K(v).bilesen.map(([c, q]) => S.mevcut(c, v.depo, '', hrc) / q))))} kit oluşturulabilir` : 'Bileşenler depoya geri girer') }, { k: 'kitL', ad: 'Kit', depo: 'depo2', yon: (v) => (kur(v) ? 'Giriş' : 'Çıkış'), sabit: (v) => [{ code: v.kit, qty: parseNum(v.adet) || 0 }] }],
      kaydet: (v, L) => { const x = { islem: v.islem, kit: v.kit, adet: parseNum(v.adet), tarih: v.tarih, depo: v.depo, depo2: v.depo2, acik: v.acik.trim(), lines: L.lines }; bitir(ctx, hrc ? { ...hepsi().find((y) => y.id === r.id), ...x } : S.yeniFis('kit', x), !hrc); } });
  }
  X.tanim('stok-kit', () => ({
    baslik: 'Stok Kit Hareket', ikon: 'layers', aciklama: 'Bileşenlerden kit oluşturun ya da kiti bileşenlerine ayırın.', araIpucu: 'Belge no, kit…', sekme: [{ id: '', ad: 'Tümü' }, { id: 'Oluştur', ad: 'Oluşturulan' }, { id: 'Boz', ad: 'Bozulan' }], alan: [ISY, TARIH(yilBasi), DEPO],
    veri: (f, id) => sirali(hepsi('kit').filter((r) => uy(r, f) && (!id || r.islem === id))).map((r) => ({ ...r, islemAd: r.islem === 'Oluştur' ? 'Kit oluşturma' : 'Kit bozma', name: S.kart(r.kit).n, d1: depoAd(r.depo), d2: depoAd(r.depo2), tutar: tutar(r.lines) })),
    kolon: [{ k: 'tarih', ad: 'Belge Tarihi', w: 110, t: 'tarih' }, { k: 'no', ad: 'Belge No', w: 140 }, { k: 'islemAd', ad: 'İşlem', w: 130, sec: true }, { k: 'name', ad: 'Kit', w: 230 }, { k: 'adet', ad: 'Kit Adedi', w: 90, t: 'num' }, { k: 'd1', ad: 'Bileşen Deposu', w: 130, sec: true }, { k: 'd2', ad: 'Kit Deposu', w: 130, sec: true }, { k: 'tutar', ad: 'Maliyet Tutarı', w: 130, t: 'para' }, { k: 'acik', ad: 'Açıklama', w: 200, gizli: true }],
    detay: { baslik: 'Bileşenler', kolon: KAL, veri: (r) => satir(r.lines) }, dugme: dugme('Yeni Kit Hareketi'), islem: { yeni: (c) => kitForm(c), duzelt: (c) => kitForm(c, c.cur), kopya: (c) => kitForm(c, c.cur, true), sil },
  }));

  /* ---------- Seri Bilgileri ---------- */
  X.tanim('seri-bilgileri', () => ({
    baslik: 'Seri Bilgileri', ikon: 'barcode', aciklama: 'Seri numaralarının raf, üst seri ve garanti bilgilerini düzenleyin.', araIpucu: 'Seri no, stok, cari…', sekme: [{ id: '', ad: 'Tümü' }, { id: 'Giriş', ad: 'Depoda' }, { id: 'Çıkış', ad: 'Müşteride' }],
    alan: [ISY, DEPO, STK, { k: 'cari', ad: 'Son cari', t: 'lk', ops: () => E.cariler() }],
    veri: (f, id) => S.seriler().filter((r) => r.isyeri === f.isy && (!id || r.yon === id) && (!f.depo || r.depot === f.depo) && (!f.stok || r.code === f.stok) && (!f.cari || r.cari === f.cari)).map((r) => ({ ...r, cariAd: r.cari ? E.cariAd(r.cari) : '', yer: r.yon === 'Çıkış' ? 'Müşteride' : 'Depoda', depoAd: r.yon === 'Çıkış' ? '' : depoAd(r.depot) })),
    kolon: [{ k: 'no', ad: 'Seri No', w: 140 }, { k: 'name', ad: 'Stok Adı', w: 210 }, { k: 'yer', ad: 'Bulunduğu Yer', w: 120, sec: true }, { k: 'depoAd', ad: 'Depo', w: 120, sec: true }, { k: 'raf', ad: 'Raf', w: 80 }, { k: 'cariAd', ad: 'Cari', w: 180 }, { k: 'garanti', ad: 'Garanti Bitişi', w: 116, t: 'tarih' }, { k: 'ust', ad: 'Üst Seri No', w: 130 }, { k: 'seri2', ad: 'Seri No-2', w: 100, gizli: true }, { k: 'code', ad: 'Stok Kodu', w: 110, gizli: true }, { k: 'tarih', ad: 'Son İşlem', w: 110, t: 'tarih', gizli: true }, { k: 'not', ad: 'Not', w: 200, gizli: true }],
    detay: { baslik: 'Hareketler', veri: (r) => r.har.map((h) => ({ ...h, cariAd: h.cari ? E.cariAd(h.cari) : '' })), kolon: [{ k: 'tarih', ad: 'İşlem Tarihi', w: 120, t: 'tarih' }, { k: 'yon', ad: 'Giriş/Çıkış', w: 100, html: yonR }, { k: 'no', ad: 'Belge No', w: 178 }, { k: 'cariAd', ad: 'Cari', w: 200 }, { k: 'acik', ad: 'Açıklama', w: 200 }] },
    dugme: [{ id: 'duzelt', ad: 'Düzelt', ikon: 'duzelt', tek: true }],
    islem: { async duzelt(c) {
      const r = c.cur, v = await c.sor({ baslik: `${r.no} · seri bilgileri`, alan: [{ k: 'seri2', ad: 'Seri No-2', val: r.seri2 }, { k: 'ust', ad: 'Üst seri no', val: r.ust }, ...(r.yon === 'Giriş' ? [{ k: 'raf', ad: 'Raf', val: r.raf }] : []), { k: 'garanti', ad: 'Garanti bitişi (gg.aa.yyyy)', val: fmtDate(r.garanti) }, { k: 'not', ad: 'Not', t: 'uzun', val: r.not }], onay: 'Kaydet', ikon: 'save',
        kontrol: (x) => { const g = isoT(x.garanti); if (x.garanti && !g) return 'Garanti bitişini gg.aa.yyyy biçiminde girin'; if (x.ust === r.no) return 'Seri kendi üst serisi olamaz'; return x.ust && !S.seriler().some((y) => y.no === x.ust) ? `${x.ust} kayıtlı bir seri değil` : ''; } });
      if (!v) return; S.seriBilgiYaz(r.no, { ...v, garanti: isoT(v.garanti) }); c.yenile(); toast(`${r.no} güncellendi`, 'success');
    } },
  }));
  const isoT = (t) => { const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec((t || '').trim()); if (!m) return ''; const d = new Date(+m[3], m[2] - 1, +m[1]); return d.getMonth() === m[2] - 1 && d.getDate() === +m[1] ? O.iso(d) : ''; };

  /* ---------- Bağımsız Seri Giriş/Çıkış ---------- */
  function seriForm(ctx, r) {
    const oku = (el) => [...new Set($('#srNo', el).value.split(/[\s,;]+/).map((x) => x.trim().toLocaleUpperCase('tr-TR')).filter(Boolean))], val = (id) => $('#' + id).value;
    const S0 = (id, ad, ops, v) => `<div class="ek-alan"><label class="form__label" for="${id}">${ad}</label><div class="select"><select id="${id}">${ops.map((x) => `<option value="${x.v}"${x.v === v ? ' selected' : ''}>${esc(x.n)}</option>`).join('')}</select></div></div>`;
    const depoda = () => S.seriler(r && r.id).filter((x) => x.yon === 'Giriş' && x.depot === val('srDepo') && x.code === val('srStok'));
    const tazele = (el) => { const n = oku(el), D = val('srYon') === 'Çıkış' ? depoda() : []; $('#srSay', el).textContent = n.length ? `${n.length} seri` : 'Barkod okuyucuyla okutabilir ya da listeyi yapıştırabilirsiniz'; $('#srSec', el).innerHTML = val('srYon') === 'Çıkış' ? (D.map((x) => `<button type="button" data-seri="${esc(x.no)}" aria-pressed="${n.includes(x.no)}">${esc(x.no)}</button>`).join('') || '<small>Bu depoda bu stokun serisi yok</small>') : ''; };
    ctx.cekmece({ baslik: r ? `${r.no} · düzelt` : 'Yeni seri girişi / çıkışı', alt: 'Stok miktarı değişmez; yalnız seri kaydı oluşur',
      html: `<div class="fis-alan">${S0('srYon', 'İşlem', [{ v: 'Giriş', n: 'Seri girişi' }, { v: 'Çıkış', n: 'Seri çıkışı' }], r ? r.yon : 'Giriş')}<div class="ek-alan"><label class="form__label is-required" for="srTar">Belge Tarihi</label><input class="input" type="date" id="srTar" max="${today()}" value="${r ? r.tarih : today()}"></div>${S0('srDepo', 'Depo', E.DEPOLAR, r ? r.depot : 'DP001')}${S0('srStok', 'Stok', S.SECIM.map((k) => ({ v: k.v, n: k.n })), r ? r.code : 'SET-001')}${S0('srCari', 'Cari', bosO(E.cariler()), r ? r.cari || '' : '')}<div class="ek-alan"><label class="form__label" for="srGar">Garanti başlangıcı</label><input class="input" type="date" id="srGar" value="${r ? r.garantiBas || '' : ''}"></div><div class="ek-alan"><label class="form__label is-required" for="srQty">Stok miktarı</label><input class="input num" id="srQty" inputmode="numeric" value="${r ? r.seriler.length : ''}" placeholder="Seri adedine eşit olmalı" autocomplete="off"></div></div>
        <details class="seri-uret"><summary>Sıralı seri numarası üret</summary><div class="seri-uret__a"><input class="input" id="suOn" placeholder="Ön ek" aria-label="Ön ek" maxlength="20"><input class="input num" id="suBas" inputmode="numeric" placeholder="Başlangıç" aria-label="Başlangıç numarası"><input class="input" id="suSon" placeholder="Son ek" aria-label="Son ek" maxlength="20"><input class="input num" id="suAdet" inputmode="numeric" placeholder="Adet" aria-label="Üretilecek adet"><button class="btn" type="button" id="suUret">Üret</button></div></details>
        <div class="ek-alan"><label class="form__label is-required" for="srNo">Seri numaraları</label><div class="textarea"><textarea id="srNo" rows="6" placeholder="Her satıra bir seri">${esc(r ? r.seriler.join('\n') : '')}</textarea></div><small id="srSay"></small><div class="seri-sec" id="srSec"></div></div><div class="ek-alan" style="margin-top:14px"><label class="form__label" for="srAck">Açıklama</label><input class="input" id="srAck" maxlength="120" value="${esc(r ? r.acik : '')}" autocomplete="off"></div>`,
      dugme: [{ id: 'kaydet', ad: 'Kaydet', ikon: 'save', cls: 'btn--primary' }],
      acildi(el) { tazele(el); el.addEventListener('input', () => tazele(el)); el.addEventListener('change', (e) => { if (e.target.tagName === 'SELECT') tazele(el); }); el.addEventListener('click', (e) => { if (e.target.closest('#suUret')) { const bs = val('suBas').trim(), ad = +val('suAdet'); if (!/^\d+$/.test(bs) || !(ad > 0 && ad <= 500)) return toast('Başlangıç numarası ve 1-500 arası adet girin', 'error'); const y = Array.from({ length: ad }, (_, i) => `${val('suOn').trim()}${String(+bs + i).padStart(bs.length, '0')}${val('suSon').trim()}`); $('#srNo', el).value = [...new Set([...oku(el), ...y.map((x) => x.toLocaleUpperCase('tr-TR'))])].join('\n'); $('#srQty', el).value = oku(el).length; tazele(el); return; } const b = e.target.closest('[data-seri]'); if (!b) return; const n = oku(el), i = n.indexOf(b.dataset.seri); if (i >= 0) n.splice(i, 1); else n.push(b.dataset.seri); $('#srNo', el).value = n.join('\n'); tazele(el); }); $('#srNo', el).focus(); },
      islem: { kaydet(el) {
        const n = oku(el), y = val('srYon'), t = val('srTar'), kod = val('srStok'), dp = val('srDepo'), H = (s, m) => { $(s).classList.add('is-invalid'); $(s).focus(); toast(m, 'error'); };
        if (!t || t > today()) return H('#srTar', 'Geçerli bir belge tarihi girin'); if (!n.length) return H('#srNo', 'En az bir seri numarası girin'); const mk = parseNum(val('srQty')); if (mk !== n.length) return H('#srQty', `Stok miktarı ile seri adedi eşit olmalı: ${n.length} seri var`);
        const L = S.seriler(r && r.id), kotu = n.filter((x) => { const s = L.find((z) => z.no === x); return y === 'Giriş' ? s && (s.yon === 'Giriş' || s.code !== kod) : !s || s.yon !== 'Giriş' || s.code !== kod || s.depot !== dp; });
        if (kotu.length) return H('#srNo', y === 'Giriş' ? `Zaten depoda ya da başka stokta: ${kotu.join(', ')}` : `Bu depoda bulunmuyor: ${kotu.join(', ')}`);
        const erken = n.filter((x) => { const s = L.find((z) => z.no === x); return s && s.tarih > t; }); if (erken.length) return H('#srTar', `${erken[0]} için bu tarihten sonra hareket var`);
        const l = S.seriFis(), k = r ? l.find((x) => x.id === r.id) : { id: l.reduce((m, x) => Math.max(m, x.id), 0) + 1, isyeri: 'ZDTEST' }; if (!r) { k.no = `SRF${today().slice(0, 4)}${String(l.reduce((m, x) => Math.max(m, +x.no.slice(-6)), 0) + 1).padStart(6, '0')}`; l.push(k); }
        Object.assign(k, { tarih: t, yon: y, depot: dp, code: kod, seriler: n, cari: val('srCari'), garantiBas: val('srGar'), acik: val('srAck').trim() }); S.seriFisYaz(l); ctx.kapat(); ctx.yaz(ctx.varsayilan()); ctx.sekmeAc(''); toast(`${k.no} kaydedildi · ${n.length} seri`, 'success');
      } } });
  }
  // Serilerin sonraki hareketi varsa fiş değiştirilemez
  const sonFis = (r) => S.seriler().filter((x) => r.seriler.includes(x.no)).every((x) => x.har[x.har.length - 1].fis === r.id);
  X.tanim('seri-giris-cikis', () => ({
    baslik: 'Bağımsız Seri Giriş/Çıkış', ikon: 'barcode', aciklama: 'İrsaliye ya da fatura olmadan seri numarası kaydedin veya düşün.', araIpucu: 'Belge no, seri, stok…', sekme: [{ id: '', ad: 'Tümü' }, { id: 'Giriş', ad: 'Giriş' }, { id: 'Çıkış', ad: 'Çıkış' }], alan: [ISY, TARIH(yilBasi), DEPO, STK],
    veri: (f, id) => sirali(S.seriFis().filter((r) => r.isyeri === f.isy && arada(r.tarih, f.tarih) && (!f.depo || r.depot === f.depo) && (!f.stok || r.code === f.stok) && (!id || r.yon === id))).map((r) => ({ ...r, name: S.kart(r.code).n, depoAd: depoAd(r.depot), cariAd: r.cari ? E.cariAd(r.cari) : '', say: r.seriler.length, liste: r.seriler.join(', ') })),
    kolon: [{ k: 'tarih', ad: 'Belge Tarihi', w: 110, t: 'tarih' }, { k: 'no', ad: 'Belge No', w: 140 }, { k: 'yon', ad: 'İşlem', w: 90, sec: true, html: yonR }, { k: 'name', ad: 'Stok Adı', w: 220 }, { k: 'depoAd', ad: 'Depo', w: 120, sec: true }, { k: 'say', ad: 'Adet', w: 70, t: 'adet' }, { k: 'liste', ad: 'Seri Numaraları', w: 260 }, { k: 'cariAd', ad: 'Cari', w: 180, gizli: true }, { k: 'garantiBas', ad: 'Garanti Başlangıcı', w: 130, t: 'tarih', gizli: true }, { k: 'acik', ad: 'Açıklama', w: 200 }],
    dugme: [{ id: 'yeni', ad: 'Yeni Seri Kaydı', ikon: 'plus', cls: 'btn--primary' }, { id: 'sil', ad: 'Sil', ikon: 'trash', tek: true, panelde: true, uygun: sonFis }, { id: 'duzelt', ad: 'Düzelt', ikon: 'duzelt', tek: true, uygun: sonFis }],
    islem: { yeni: (c) => seriForm(c), duzelt: (c) => seriForm(c, c.cur), async sil(c) { const r = c.cur; if (!(await c.sor({ baslik: `${r.no} silinsin mi?`, metin: `${r.say} serinin bu hareketi geri alınır.`, onay: 'Sil', ikon: 'trash', cls: 'btn--danger' }))) return; S.seriFisYaz(S.seriFis().filter((x) => x.id !== r.id)); c.yenile(); toast(`${r.no} silindi`, 'success'); } },
  }));

  /* ---------- Depo Sayımı ---------- */
  function sayimForm(ctx, r) {
    const M = {}; let goster = false; if (r) r.lines.forEach((l) => { M[l.code] = String(l.qty).replace('.', ','); });
    const ciz = (el) => { const dp = $('#syDepo').value; $('#syTab', el).innerHTML = ctx.tablo([{ k: 'v', ad: 'Stok Kodu', w: 150 }, { k: 'n', ad: 'Stok Adı', w: 280 }, { k: 'barkod', ad: 'Barkod', w: 130 }, ...(goster ? [{ k: 'm', ad: 'Sistemde', w: 100, t: 'num', duzen: (k) => fmt2.format(S.mevcut(k.v, dp, $('#syTar').value)) }] : []), { k: 'q', ad: 'Sayılan', w: 120, t: 'num', duzen: (k) => `<input class="input num" data-say="${k.v}" value="${esc(M[k.v] ?? '')}" inputmode="decimal" autocomplete="off" aria-label="${esc(k.n)} sayılan miktar" placeholder="–">` }, { k: 'unit', ad: 'Birim', w: 70 }], S.SECIM); say(el); };
    const say = (el) => { const n = Object.values(M).filter((x) => x !== '').length; $('#sySay', el).innerHTML = `<b>${n}</b> / ${S.SECIM.length} stok sayıldı`; };
    ctx.cekmece({ baslik: r ? `${r.no} · sayıma devam et` : 'Yeni depo sayımı', alt: 'Boş bırakılan stoklar sayılmamış kabul edilir; rafta yoksa 0 yazın', genis: true,
      html: `<div class="fis-alan"><div class="ek-alan"><label class="form__label" for="syDepo">Depo</label><div class="select"><select id="syDepo">${E.DEPOLAR.map((d) => `<option value="${d.v}"${r && r.depo === d.v ? ' selected' : ''}>${esc(d.n)}</option>`).join('')}</select></div></div><div class="ek-alan"><label class="form__label is-required" for="syTar">Sayım Tarihi</label><input class="input" type="date" id="syTar" max="${today()}" value="${r ? r.tarih : today()}"></div><div class="ek-alan"><label class="form__label" for="syKim">Sayım sorumlusu</label><div class="select"><select id="syKim">${bosO(E.TEMSILCI, 'Seçilmedi').map((x) => `<option value="${x.v}"${r && r.sorumlu === x.v ? ' selected' : ''}>${esc(x.n)}</option>`).join('')}</select></div></div><div class="ek-alan ek-alan--genis"><label class="form__label" for="syAck">Açıklama</label><input class="input" id="syAck" maxlength="120" value="${esc(r ? r.acik : '')}" autocomplete="off"></div></div>
        <div class="fis-bas"><label class="search fis-oku">${ic('barcode')}<input type="search" id="syBar" placeholder="Barkod okutun ya da kod yazıp Enter" aria-label="Barkod okut" autocomplete="off"></label><span id="sySay" style="flex:1"></span><label class="switch"><input type="checkbox" id="syGos"><span class="switch__track" aria-hidden="true"></span><span>Sistem miktarını göster</span></label></div><div id="syTab"></div>`,
      dugme: [{ id: 'kaydet', ad: 'Kaydet', ikon: 'save' }, { id: 'fark', ad: 'Kaydet ve karşılaştır', ikon: 'check', cls: 'btn--primary' }],
      acildi(el) {
        ciz(el); $('#syBar').focus();
        el.addEventListener('change', (e) => { if (e.target.id === 'syGos') goster = e.target.checked; if (['syGos', 'syDepo', 'syTar'].includes(e.target.id)) ciz(el); });
        el.addEventListener('input', (e) => { const c = e.target.dataset.say; if (c) { M[c] = e.target.value.trim(); say(el); } });
        el.addEventListener('keydown', (e) => {
          if (e.key !== 'Enter') return; const c = e.target.dataset.say;
          if (c) { e.preventDefault(); const l = $$('[data-say]', el), n = l[l.indexOf(e.target) + 1]; if (n) { n.focus(); n.select(); } return; }
          if (e.target.id !== 'syBar') return; e.preventDefault(); const q = e.target.value.trim(), k = S.KART.find((x) => x.barkod === q || O.norm(x.v) === O.norm(q)); if (!q) return; if (!k) { e.target.select(); return toast(`${q} bulunamadı`, 'error'); }
          M[k.v] = String((parseNum(M[k.v]) || 0) + 1).replace('.', ','); ciz(el); e.target.value = ''; toast(`${k.n}: ${M[k.v]}`);
        });
      },
      islem: { kaydet: (el) => kaydet(el, false), fark: (el) => kaydet(el, true) } });
    function kaydet(el, git) {
      const t = $('#syTar').value; if (!t || t > today()) { $('#syTar').classList.add('is-invalid'); return toast('Geçerli bir sayım tarihi girin', 'error'); }
      const kotu = Object.entries(M).find(([, v]) => v !== '' && !/^\d+([.,]\d+)?$/.test(v)); if (kotu) { const i = $(`[data-say="${kotu[0]}"]`, el); i.classList.add('is-invalid'); i.focus(); return toast('Miktar sayı olmalı', 'error'); }
      const lines = Object.entries(M).filter(([, v]) => v !== '').map(([code, v]) => ({ code, qty: parseNum(v) })); if (!lines.length) return toast('En az bir stok sayın', 'error');
      const x = { depo: $('#syDepo').value, tarih: t, sorumlu: $('#syKim').value, acik: $('#syAck').value.trim(), lines }, k = r ? { ...hepsi().find((y) => y.id === r.id), ...x } : S.yeniFis('sayim', { ...x, durum: 'Açık' });
      S.fisYaz(k); if (git) { location.href = `sayim-karsilastirma.html?sayim=${k.id}`; return; } ctx.kapat(); ctx.yaz(ctx.varsayilan()); ctx.sekmeAc('Açık'); toast(`${k.no} kaydedildi · ${lines.length} stok sayıldı`, 'success');
    }
  }
  const farkSay = (r) => r.lines.filter((l) => l.qty !== S.mevcut(l.code, r.depo, r.tarih)).length;
  X.tanim('depo-sayimi', () => { const acik = (r) => r.durum === 'Açık'; return {
    baslik: 'Depo Sayımı', ikon: 'list', aciklama: 'Depoyu sayın, sistemle karşılaştırın, farkları stoğa işleyin.', araIpucu: 'Sayım no, açıklama…', sekme: [{ id: 'Açık', ad: 'Açık', uyari: true }, { id: 'Stoğa işlendi', ad: 'Stoğa işlenen' }, { id: '', ad: 'Tümü' }], alan: [ISY, TARIH(yilBasi, 'Sayım Tarihi'), DEPO],
    veri: (f, id) => sirali(hepsi('sayim').filter((r) => uy(r, f) && (!id || r.durum === id))).map((r) => ({ ...r, depoAd: depoAd(r.depo), kim: (E.TEMSILCI.find((x) => x.v === r.sorumlu) || { n: '' }).n, say: r.lines.length, sonuc: r.durum === 'Açık' ? (farkSay(r) ? `${farkSay(r)} stokta fark var` : 'Fark yok') : r.fark })),
    kolon: [{ k: 'tarih', ad: 'Sayım Tarihi', w: 116, t: 'tarih' }, { k: 'no', ad: 'Sayım No', w: 140 }, { k: 'depoAd', ad: 'Depo', w: 130, sec: true }, { k: 'acik', ad: 'Açıklama', w: 220 }, { k: 'say', ad: 'Sayılan Stok', w: 110, t: 'adet' }, { k: 'sonuc', ad: 'Sonuç', w: 230 }, { k: 'kim', ad: 'Sorumlu', w: 140, sec: true, gizli: true }, { k: 'durum', ad: 'Durum', w: 120, sec: true, html: (r) => `<span class="rep-badge rep-badge--${acik(r) ? 'amber' : 'green'}">${r.durum}</span>` }],
    detay: { baslik: 'Sayılan stoklar', kolon: [KAL[0], KAL[1], { ...KAL[2], ad: 'Sayılan' }, KAL[3]], veri: (r) => satir(r.lines) },
    dugme: [{ id: 'yeni', ad: 'Yeni Sayım', ikon: 'plus', cls: 'btn--primary' }, { id: 'sil', ad: 'Sil', ikon: 'trash', tek: true, panelde: true, uygun: acik }, { id: 'devam', ad: 'Devam et', ikon: 'file', tek: true, uygun: acik }, { id: 'fark', ad: 'Karşılaştır', ikon: 'check', tek: true, uygun: acik }],
    islem: { yeni: (c) => sayimForm(c), devam: (c) => sayimForm(c, c.cur), fark: (c) => { location.href = `sayim-karsilastirma.html?sayim=${c.cur.id}`; }, sil },
  }; });

  /* ---------- Sayım Karşılaştırma ---------- */
  const SY = () => sirali(hepsi('sayim')), secili = new URLSearchParams(location.search).get('sayim');
  if (document.body.dataset.ekran === 'sayim-karsilastirma') {
    const L = SY(), ilk = L.find((r) => String(r.id) === secili) || L.find((r) => r.durum === 'Açık') || L[0], al = (f) => hepsi('sayim').find((r) => String(r.id) === f.sayim);
    const hesap = (r) => S.KART.map((k) => { const l = r.lines.find((x) => x.code === k.v), islendi = r.durum !== 'Açık', sis = l && islendi && l.sistem !== undefined ? l.sistem : S.mevcut(k.v, r.depo, r.tarih), fark = l ? round2(l.qty - sis) : null, m = S.maliyet(k.v, r.tarih); return { id: k.v, code: k.v, ad: k.n, name: k.n, unit: k.unit, sistem: sis, sayilan: l ? l.qty : null, fark, mal: m, farkT: fark === null ? null : round2(fark * m), sonuc: fark === null ? 'Sayılmadı' : fark > 0 ? 'Fazla' : fark < 0 ? 'Eksik' : 'Tutuyor' }; });
    rapor('sayim-karsilastirma', {
      baslik: 'Depo Sayımı Karşılaştırma', aciklama: 'Sayılan miktarı sayım günündeki sistem miktarıyla karşılaştırır.',
      sekme: [{ id: 'fark', ad: 'Fark olan', uyari: true }, { id: 'tut', ad: 'Tutan' }, { id: 'yok', ad: 'Sayılmayan' }, { id: '', ad: 'Tümü' }], alan: [{ k: 'sayim', ad: 'Sayım', t: 'sec', on: true, ops: L.map((r) => ({ v: String(r.id), n: `${r.no} · ${depoAd(r.depo)} · ${fmtDate(r.tarih)}` })), def: ilk ? String(ilk.id) : '' }, { k: 'sifir', ad: 'Sayımı ve stoğu sıfır olanlar gelmesin', t: 'sw', on: true, def: true }],
      veri: (f, id) => { const r = al(f); return r ? hesap(r).filter((x) => !f.sifir || x.sistem || x.sayilan).filter((x) => !id || (id === 'yok' ? x.fark === null : id === 'tut' ? x.fark === 0 : x.fark)) : []; },
      ozet: (rows, f) => { const r = al(f); if (!r) return []; const h = hesap(r).filter((x) => x.fark), T = (l) => fmt2.format(Math.abs(l.reduce((s, x) => s + x.farkT, 0))) + ' ₺', n = h.reduce((s, x) => s + x.farkT, 0); return [['Fazla', T(h.filter((x) => x.fark > 0))], ['Eksik', T(h.filter((x) => x.fark < 0))], ['Net fark', (n < 0 ? '−' : '') + T(h)], ['Durum', r.durum]]; },
      kolon: [{ k: 'code', ad: 'Stok Kodu', w: 150 }, { k: 'name', ad: 'Stok Adı', w: 290 }, { k: 'sistem', ad: 'Sistemde', w: 100, t: 'num' }, { k: 'sayilan', ad: 'Sayılan', w: 100, t: 'num' }, { k: 'fark', ad: 'Fark', w: 100, t: 'num', html: (r) => (r.fark === null ? '' : `<b class="${r.fark < 0 ? 'fis-eksi' : ''}">${r.fark > 0 ? '+' : ''}${fmt2.format(r.fark)}</b>`) }, { k: 'unit', ad: 'Birim', w: 70 }, { k: 'sonuc', ad: 'Sonuç', w: 110, sec: true, html: (r) => `<span class="rep-badge rep-badge--${{ Fazla: 'blue', Eksik: 'red', Tutuyor: 'green', Sayılmadı: 'gray' }[r.sonuc]}">${r.sonuc}</span>` }, { k: 'mal', ad: 'Birim Maliyet', w: 120, t: 'para' }, { k: 'farkT', ad: 'Fark Tutarı', w: 130, t: 'para', top: true }],
      dugme: [{ id: 'fis', ad: 'Farkları stoğa işle', ikon: 'check', cls: 'btn--primary' }],
      islem: { async fis(c) {
        const r = al(c.f); if (!r) return toast('Sayım seçin', 'error'); if (r.durum !== 'Açık') return toast(`${r.no} zaten stoğa işlendi`, 'error');
        const h = hesap(r), F = h.filter((x) => x.fark > 0), E1 = h.filter((x) => x.fark < 0);
        if (!(await c.sor({ baslik: 'Farklar stoğa işlensin mi?', metin: `${r.no} kapanır ve bir daha değiştirilemez. Fişler sayım tarihiyle (${fmtDate(r.tarih)}) oluşur.`, liste: [F.length && `Giriş fişi: ${F.length} stok, ${fmt2.format(F.reduce((s, x) => s + x.fark, 0))} adet`, E1.length && `Çıkış fişi: ${E1.length} stok, ${fmt2.format(-E1.reduce((s, x) => s + x.fark, 0))} adet`, !F.length && !E1.length && 'Fark yok; fiş oluşmaz', h.some((x) => x.fark === null) && `${h.filter((x) => x.fark === null).length} sayılmayan stok olduğu gibi kalır`].filter(Boolean), onay: 'Stoğa işle', ikon: 'check' }))) return;
        const nolar = [[F, 'STG-101'], [E1, 'STC-101']].filter(([l]) => l.length).map(([l, hr]) => { const x = S.yeniFis('hareket', { hareket: hr, tarih: r.tarih, depo: r.depo, depo2: '', acik: `${r.no} sayım farkı`, sayimId: r.id, lines: l.map((y) => ({ code: y.code, qty: Math.abs(y.fark), price: y.mal })) }); S.fisYaz(x); return x.no; });
        S.fisYaz({ ...r, durum: 'Stoğa işlendi', fark: nolar.length ? nolar.join(', ') + ' oluştu' : 'Fark çıkmadı', lines: r.lines.map((l) => ({ ...l, sistem: h.find((x) => x.code === l.code).sistem })) });
        c.uygula(); c.sonuc(`${r.no} stoğa işlendi`, nolar.map((n) => `${n} · ${depoAd(r.depo)}`), nolar.length ? ['Stok hareketleri', 'stok-hareket.html'] : null);
      } },
    });
  }
})();
