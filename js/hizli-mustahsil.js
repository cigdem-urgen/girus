/* =========================================================
   girus · Hızlı Müstahsil Girişi
   Alım satırları elle girilir ya da Excel'den (.xlsx / .csv) alınır; seçili
   satırlardan her üretici için bir müstahsil makbuzu oluşturulur ve
   Müstahsil Makbuz İşlemleri listesine "Hazır" durumunda düşer.
   Bağ-Kur kesintisi "Hayır" olan satırlar ayrı makbuza gider.
   ========================================================= */
(() => {
  const { $, $$, esc, norm, fmt2, fmt4, money, round2, parseNum, today, nowTime, read, write, toast, ic, lkCell, lookup, shell, fmtDate, xlsx, indir } = window.ORTAK;
  const D = window.MUSTAHSIL;
  const KEY = 'girus.hizliMustahsil.v1';
  const SRC = { Stok: D.STOK, Muhasebe: D.MUH, Hizmet: D.HIZ };
  const TIP = { S: 'Stok', M: 'Muhasebe', H: 'Hizmet' };
  const fmtRate = (r) => String(r).replace('.', ',');
  const KESINTI = ['stopaj', 'borsa', 'bagkur', 'fon'];

  /* ---------- Satırlar ---------- */
  const ayBasi = () => today().slice(0, 8) + '01';
  const bul = (tip, kod) => (SRC[tip] || []).find((x) => norm(x.v) === norm(kod));
  const S = (id, tc, ad, soyad, kod, qty, price, bagkur = 'Evet') => { const s = D.STOK.find((x) => x.v === kod); return { id, isyeri: 'ZDTEST', tarih: today(), tc, ad, soyad, tip: 'Stok', kod, name: s.n, unit: s.unit, qty, price, bagkur }; };
  const seed = () => [
    S(1, '11111111101', 'Mehmet', 'Yıldırım', 'TRM-001', 420, 92),
    S(2, '11111111101', 'Mehmet', 'Yıldırım', 'TRM-005', 35, 380),
    S(3, '11111111102', 'Ayşe', 'Demirtaş', 'TRM-002', 180, 145),
    S(4, '11111111106', 'Zeynep', 'Arslan', 'TRM-003', 650, 78, 'Hayır'),
  ];
  let rows = read(KEY, null) || seed();
  const sel = new Set();
  const persist = () => write(KEY, rows);
  const tutar = (r) => round2((r.qty || 0) * (r.price || 0));
  const adSoyad = (r) => `${r.ad} ${r.soyad}`.trim().replace(/\s+/g, ' ');

  // Satırdaki eksik ya da hatalı bilgi; sorun yoksa boş metin
  function hata(r) {
    if (!r.tc) return 'TC Kimlik No girilmedi';
    if (!/^[1-9]\d{10}$/.test(r.tc)) return 'TC Kimlik No 11 haneli olmalı';
    if (!r.ad.trim() || !r.soyad.trim()) return 'Ad ve soyad girilmedi';
    const kayitli = D.URETICI[D.TC[r.tc]];
    if (kayitli && norm(kayitli) !== norm(adSoyad(r))) return `Bu TC Kimlik No ${kayitli} adına kayıtlı`;
    const ayni = !kayitli && rows.find((x) => x !== r && x.tc === r.tc && x.ad.trim() && x.soyad.trim() && norm(adSoyad(x)) !== norm(adSoyad(r)));
    if (ayni) return `Aynı TC Kimlik No başka satırda ${adSoyad(ayni)} adına girilmiş`;
    if (!r.kod) return 'Stok/muhasebe kodu girilmedi';
    if (!bul(r.tip, r.kod)) return `"${r.kod}" kodu ${r.tip.toLocaleLowerCase('tr-TR')} listesinde yok`;
    if (!(r.qty > 0)) return 'Miktar sıfırdan büyük olmalı';
    if (!(r.price > 0)) return 'Birim fiyat sıfırdan büyük olmalı';
    return '';
  }

  /* ---------- Sarı alanlar ---------- */
  const lk = lookup({
    optionsOf(inp) {
      const k = inp.dataset.lk;
      if (k === 'kod') return SRC[satir(inp).tip] || [];
      if (k === 'isyeri') return D.ISYERI;
      if (k === 'hareket') return Object.entries(D.HAREKET).map(([v, n]) => ({ v, n }));
      if (k === 'para') return D.PARA;
      if (k === 'depo') return D.DEPO;
      return D.KES[k].map((x) => ({ v: x.v, n: `%${fmtRate(x.r)} · ${x.n}` }));
    },
    onPick(inp, o) {
      const k = inp.dataset.lk;
      if (KESINTI.includes(k)) $(`#${k}Oran`).value = o ? `%${fmtRate(D.rateOf(k, o.v))}` : '';
      if (k === 'para') { $('#kur').value = o ? fmt4.format(D.KUR[o.v] || 1) : ''; $('#kur').readOnly = !o || o.v === 'TRY'; $('#kur').classList.remove('is-invalid'); }
      if (k === 'hareket' && o) lk.setById('stopaj', o.v === 'MM-102' ? 'STP-1' : 'STP-2');
      if (k === 'kod') {
        const r = satir(inp), s = o && bul(r.tip, o.v);
        r.kod = o ? o.v : ''; r.name = s ? s.n : ''; r.unit = s ? s.unit : '';
        if (s && !r.price) r.price = s.price;
        degisti(r); render(); odak(r.id, 'qty');
      }
      if (k === 'isyeri' && o && o.v !== aralik.isyeri) listeAl();
      if (k !== 'kod') ozet();
    },
  });
  const satir = (el) => rows.find((r) => r.id === +(el.dataset.i || el.dataset.id));
  const odak = (id, f) => { const el = $(`#satirBody [data-f="${f}"][data-i="${id}"]`); if (el) { el.focus(); el.select && el.select(); } };

  /* ---------- Liste ---------- */
  let aralik = { bas: ayBasi(), bit: today(), isyeri: 'ZDTEST' };
  let shown = [];
  const colText = (r, k) => (k === 'qty' || k === 'price' ? fmt2.format(r[k] || 0) : k === 'tutar' ? fmt2.format(tutar(r)) : String(r[k] ?? ''));
  function filtrele() {
    const cf = {};
    $$('[data-cf]').forEach((el) => { const v = el.value.trim(); if (v) cf[el.dataset.cf] = el.tagName === 'SELECT' ? { e: v } : { q: norm(v) }; });
    $('#btnColClear').hidden = !Object.keys(cf).length;
    return rows.filter((r) => r.isyeri === aralik.isyeri && (!aralik.bas || r.tarih >= aralik.bas) && (!aralik.bit || r.tarih <= aralik.bit)
      && Object.entries(cf).every(([k, c]) => (c.e ? r[k] === c.e : norm(colText(r, k)).includes(c.q))));
  }
  const cell = (r, f, label, o = {}) => `<input class="input${o.num ? ' num' : ''} req" data-f="${f}" data-i="${r.id}" value="${esc(o.num ? (r[f] ? fmt2.format(r[f]) : '') : r[f])}" autocomplete="off" aria-label="${label}"${o.x || ''}>`;
  const opts = (list, cur) => list.map((x) => `<option${x === cur ? ' selected' : ''}>${x}</option>`).join('');
  function render() {
    shown = filtrele();
    $('#satirCount').textContent = `${shown.length} satır`;
    $('#satirBody').innerHTML = shown.length ? shown.map((r) => {
      const h = hata(r);
      return `<tr data-id="${r.id}" class="${h ? 'is-hatali' : ''}">
        <td class="col-check"><input type="checkbox" data-sec="${r.id}" aria-label="Satırı seç"${sel.has(r.id) ? ' checked' : ''}></td>
        <td>${cell(r, 'tc', 'TC Kimlik No', { x: ' inputmode="numeric" maxlength="11"' })}</td><td>${cell(r, 'ad', 'Adı')}</td><td>${cell(r, 'soyad', 'Soyadı')}</td>
        <td><div class="select"><select data-f="tip" data-i="${r.id}" aria-label="Tip">${opts(Object.values(TIP), r.tip)}</select></div></td>
        <td>${lkCell('kod', r.id, r.kod, 'Stok/muhasebe kodu', { req: true })}</td><td class="mm-name" title="${esc(r.name)}">${esc(r.name)}</td><td>${esc(r.unit)}</td>
        <td>${cell(r, 'qty', 'Miktar', { num: true, x: ' inputmode="decimal"' })}</td><td>${cell(r, 'price', 'Belge birim fiyat', { num: true, x: ' inputmode="decimal"' })}</td>
        <td class="num" data-tutar="${r.id}">${fmt2.format(tutar(r))}</td>
        <td><div class="select"><select data-f="bagkur" data-i="${r.id}" aria-label="Bağ-Kur kesintisi var mı?">${opts(['Evet', 'Hayır'], r.bagkur)}</select></div></td>
        <td class="col-check"><button class="btn btn--icon btn--sm btn--danger-ghost" type="button" data-del="${r.id}" aria-label="Satırı sil">${ic('trash')}</button></td></tr>
        ${h ? `<tr class="hz-why" data-why="${r.id}"><td colspan="13">${esc(h)}</td></tr>` : ''}`;
    }).join('') : '<tr class="empty"><td colspan="13"><div class="empty-state"><strong>Satır yok</strong><p>Satır ekleyin ya da Excel’den alın.</p></div></td></tr>';
    ozet();
  }
  // Yazarken tabloyu yeniden çizmeden uyarı satırını tazeler (odak kaybolmasın)
  function uyari() {
    shown.forEach((r) => {
      const tr = $(`#satirBody tr[data-id="${r.id}"]`); if (!tr) return;
      const h = hata(r); let why = $(`#satirBody [data-why="${r.id}"]`);
      tr.classList.toggle('is-hatali', !!h);
      if (!h) return why && why.remove();
      if (!why) { tr.insertAdjacentHTML('afterend', `<tr class="hz-why" data-why="${r.id}"><td colspan="13"></td></tr>`); why = tr.nextElementSibling; }
      why.firstElementChild.textContent = h;
    });
  }
  const secili = () => shown.filter((r) => sel.has(r.id));
  function gruplar() {
    const g = new Map();
    secili().filter((r) => !hata(r)).forEach((r) => { const k = `${r.tc}|${r.bagkur}`; if (!g.has(k)) g.set(k, []); g.get(k).push(r); });
    return [...g.values()];
  }
  const kodlar = (bagkur) => ({ stopaj: $('#stopaj').value.trim(), borsa: $('#borsa').value.trim(), bagkur: bagkur === 'Hayır' ? 'BGK-0' : $('#bagkur').value.trim(), fon: $('#fon').value.trim() });
  function odenecek(grp) {
    const mal = round2(grp.reduce((s, r) => s + (r.qty || 0) * (r.price || 0), 0)), k = kodlar(grp[0].bagkur);
    return round2(mal - KESINTI.reduce((s, x) => s + round2(mal * D.rateOf(x, k[x]) / 100), 0));
  }
  function ozet() {
    const s = secili(), g = gruplar(), bozuk = s.filter(hata).length;
    $('#ozet').innerHTML = s.length ? `<b>${s.length}</b> satır · <b>${g.length}</b> makbuz · ödenecek <b>${money(g.reduce((t, x) => t + odenecek(x), 0), $('#para').value.trim() || 'TRY')}</b>${bozuk ? ` · <span class="da-eksik">${bozuk} satırda eksik var</span>` : ''}` : 'Satır seçilmedi';
    $('#btnOlustur').disabled = !s.length;
    $('#btnSecSil').disabled = !s.length;
    const all = $('#checkAll'); all.checked = !!shown.length && s.length === shown.length; all.indeterminate = s.length > 0 && s.length < shown.length;
    silOnay(false);
  }
  function degisti() { persist(); $('#sonuc').hidden = true; }

  const body = $('#satirBody');
  body.addEventListener('input', (e) => {
    const el = e.target.closest('input[data-f]'); if (!el) return;
    const r = satir(el), f = el.dataset.f;
    if (f === 'qty' || f === 'price') {
      const n = parseNum(el.value); el.classList.toggle('is-invalid', Number.isNaN(n) || n < 0);
      r[f] = Number.isNaN(n) ? 0 : n; $(`[data-tutar="${r.id}"]`).textContent = fmt2.format(tutar(r));
    } else if (f === 'tc') {
      el.value = r.tc = el.value.replace(/\D/g, '');
      // Kayıtlı üreticinin adı kendiliğinden gelir
      const ad = D.URETICI[D.TC[r.tc]];
      if (ad) { const p = ad.split(' '); r.soyad = p.pop(); r.ad = p.join(' '); ['ad', 'soyad'].forEach((x) => { $(`#satirBody [data-f="${x}"][data-i="${r.id}"]`).value = r[x]; }); }
    } else r[f] = el.value;
    degisti(); ozet();
  });
  body.addEventListener('focusout', (e) => {
    const el = e.target.closest('input[data-f]'); if (!el) return;
    if (['qty', 'price'].includes(el.dataset.f) && !el.classList.contains('is-invalid') && el.value.trim()) el.value = fmt2.format(parseNum(el.value));
    uyari();
  });
  body.addEventListener('change', (e) => {
    const c = e.target.closest('[data-sec]');
    if (c) { c.checked ? sel.add(+c.dataset.sec) : sel.delete(+c.dataset.sec); return ozet(); }
    const s = e.target.closest('select[data-f]'); if (!s) return;
    const r = satir(s); r[s.dataset.f] = s.value;
    if (s.dataset.f === 'tip') { r.kod = ''; r.name = ''; r.unit = ''; }
    degisti(); render(); $(`#satirBody select[data-f="${s.dataset.f}"][data-i="${r.id}"]`)?.focus();
  });
  body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    rows = rows.filter((r) => r.id !== +b.dataset.del); sel.delete(+b.dataset.del); degisti(); render();
  });
  $('#checkAll').addEventListener('change', (e) => { shown.forEach((r) => (e.target.checked ? sel.add(r.id) : sel.delete(r.id))); render(); });
  let t; $$('[data-cf]').forEach((el) => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { clearTimeout(t); t = setTimeout(render, 150); }));
  const sutunTemizle = () => $$('[data-cf]').forEach((el) => (el.value = ''));
  $('#btnColClear').addEventListener('click', () => { sutunTemizle(); render(); });

  const nextId = () => rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;
  // Yeni satırlar bugünün tarihini alır; aralık dışında kalırlarsa bitiş/başlangıç genişletilir
  function goster() {
    sutunTemizle();
    if (aralik.bit && aralik.bit < today()) { aralik.bit = today(); $('#tarBit').value = aralik.bit; }
    if (aralik.bas && aralik.bas > today()) { aralik.bas = today(); $('#tarBas').value = aralik.bas; }
  }
  $('#btnSatir').addEventListener('click', () => {
    const r = { id: nextId(), isyeri: aralik.isyeri, tarih: today(), tc: '', ad: '', soyad: '', tip: 'Stok', kod: '', name: '', unit: '', qty: 0, price: 0, bagkur: 'Evet' };
    rows.push(r); sel.add(r.id); goster(); degisti(); render(); odak(r.id, 'tc');
  });
  const btnSecSil = $('#btnSecSil');
  function silOnay(on) { btnSecSil.classList.toggle('btn--danger', on); btnSecSil.querySelector('span').textContent = on ? 'Silmeyi onayla' : 'Seçilenleri sil'; }
  btnSecSil.addEventListener('click', () => {
    if (!btnSecSil.classList.contains('btn--danger')) return silOnay(true);
    const ids = new Set(secili().map((r) => r.id)); rows = rows.filter((r) => !ids.has(r.id)); sel.clear(); degisti(); render(); toast(`${ids.size} satır silindi`, 'success');
  });
  // Tarih ya da işyeri değişince liste kendiliğinden tazelenir
  function listeAl() {
    const bas = $('#tarBas').value, bit = $('#tarBit').value, ters = bas && bit && bas > bit;
    $('#tarBit').classList.toggle('is-invalid', !!ters); if (ters) return toast('Bitiş tarihi başlangıçtan önce olamaz', 'error');
    aralik = { bas, bit, isyeri: $('#isyeri').value.trim() || aralik.isyeri }; sel.clear(); render(); shown.filter((r) => !hata(r)).forEach((r) => sel.add(r.id)); render();
  }
  ['#tarBas', '#tarBit'].forEach((s) => $(s).addEventListener('change', listeAl));

  /* ---------- Excel şablonu ---------- */
  const COLS = ['TC Kimlik No', 'Adı', 'Soyadı', 'Tip', 'Stok/Muhasebe Kodu', 'Miktar', 'Belge Br. Fiyat', 'Bağ-Kur Kesintisi Var mı?'];
  const ALAN = ['tc', 'ad', 'soyad', 'tip', 'kod', 'qty', 'price', 'bagkur'];
  $('#btnSablon').addEventListener('click', () => {
    // TC sütunu metin biçiminde: Excel 11 haneli numarayı üslü gösterime çevirmesin
    indir('hizli-mustahsil-sablon.xlsx', xlsx('Müstahsil', [COLS, ['11111111101', 'Mehmet', 'Yıldırım', 'S', 'TRM-001', 100, 92, 'Evet']], [16, 18, 18, 8, 22, 12, 16, 26]));
    toast('Şablon indirildi; 2. satır örnektir, silip kendi satırlarınızı girin');
  });

  /* ---------- Excel okuma ---------- */
  async function unzip(buf) {
    const v = new DataView(buf), u = new Uint8Array(buf), dec = new TextDecoder(), out = {};
    let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('zip');
    let p = v.getUint32(e + 16, true);
    for (let i = v.getUint16(e + 10, true); i > 0; i--) {
      const m = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true);
      const name = dec.decode(u.subarray(p + 46, p + 46 + nl));
      if (/^xl\/(sharedStrings|workbook|_rels\/workbook|worksheets\/[^/]+)\.xml(\.rels)?$/.test(name)) {
        const s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = u.subarray(s, s + size);
        out[name] = m === 0 ? dec.decode(raw) : await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
      }
      p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return out;
  }
  async function xlsxOku(file) {
    const f = await unzip(await file.arrayBuffer());
    const xml = (s) => new DOMParser().parseFromString(s, 'application/xml');
    const metin = (n) => [...n.getElementsByTagNameNS('*', 't')].filter((x) => x.parentNode.localName !== 'rPh').map((x) => x.textContent).join('');
    const ss = f['xl/sharedStrings.xml'] ? [...xml(f['xl/sharedStrings.xml']).getElementsByTagNameNS('*', 'si')].map(metin) : [];
    // İlk sayfa: workbook sırasına göre
    const rid = [...xml(f['xl/workbook.xml']).getElementsByTagNameNS('*', 'sheet')][0].getAttribute('r:id');
    const rel = [...xml(f['xl/_rels/workbook.xml.rels']).getElementsByTagNameNS('*', 'Relationship')].find((x) => x.getAttribute('Id') === rid).getAttribute('Target');
    const sh = f[rel.startsWith('/') ? rel.slice(1) : 'xl/' + rel];
    return [...xml(sh).getElementsByTagNameNS('*', 'row')].map((row) => {
      const o = [];
      [...row.getElementsByTagNameNS('*', 'c')].forEach((c, i) => {
        const ref = (c.getAttribute('r') || '').replace(/\d/g, ''), col = ref ? [...ref].reduce((s, x) => s * 26 + x.charCodeAt(0) - 64, 0) - 1 : i;
        const t = c.getAttribute('t'), val = c.getElementsByTagNameNS('*', 'v')[0]?.textContent ?? '';
        o[col] = t === 's' ? ss[+val] : t === 'inlineStr' ? metin(c) : t === 'str' || t === 'b' || t === 'e' ? val : val === '' ? '' : Number(val);
      });
      return o;
    });
  }
  function csvOku(text) {
    text = text.replace(/^\ufeff/, '');
    const sep = (text.split('\n')[0].match(/;/g) || []).length ? ';' : text.includes('\t') ? '\t' : ',';
    const out = [[]]; let c = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const x = text[i];
      if (q) { if (x === '"') { if (text[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; }
      else if (x === '"') q = true;
      else if (x === sep) { out[out.length - 1].push(c); c = ''; }
      else if (x === '\n') { out[out.length - 1].push(c); out.push([]); c = ''; }
      else if (x !== '\r') c += x;
    }
    out[out.length - 1].push(c);
    return out;
  }
  const sade = (s) => norm(s).replace(/[^a-zçğıöşü0-9]/g, '');
  $('#btnExcel').addEventListener('click', () => $('#dosya').click());
  $('#dosya').addEventListener('change', async (e) => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    let tablo;
    try {
      if (/\.csv$/i.test(file.name)) {
        // Excel'in Türkçe CSV'si windows-1254 olabilir
        const b = await file.arrayBuffer(); let s;
        try { s = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (x) { s = new TextDecoder('windows-1254').decode(b); }
        tablo = csvOku(s);
      } else if (/\.xlsx$/i.test(file.name)) tablo = await xlsxOku(file);
      else return toast('Yalnız .xlsx ya da .csv dosyası alınabilir', 'error');
    } catch (x) { return toast(`${file.name} okunamadı; şablonu indirip onunla deneyin`, 'error'); }
    const hi = tablo.findIndex((r) => [...r].some((c) => sade(c) === sade(COLS[0])));
    const yer = hi < 0 ? [] : COLS.map((c) => [...tablo[hi]].findIndex((x) => sade(x) === sade(c)));
    const eksik = hi < 0 ? COLS : COLS.filter((_, i) => yer[i] < 0);
    if (eksik.length) return toast(`Dosyada şu sütunlar yok: ${eksik.join(', ')}`, 'error');
    let id = nextId();
    const yeni = tablo.slice(hi + 1).filter((r) => [...r].some((c) => String(c ?? '').trim())).map((r) => {
      const o = { id: id++, isyeri: aralik.isyeri, tarih: today() };
      ALAN.forEach((a, i) => { const x = r[yer[i]] ?? ''; o[a] = a === 'qty' || a === 'price' ? (typeof x === 'number' ? x : parseNum(x) || 0) : String(x).trim(); });
      const tp = norm(o.tip); o.tip = tp.startsWith('m') ? 'Muhasebe' : tp.startsWith('h') ? 'Hizmet' : 'Stok';
      o.bagkur = /^(h|0|n|false)/.test(norm(o.bagkur)) ? 'Hayır' : 'Evet';
      const s = bul(o.tip, o.kod); if (s) o.kod = s.v;
      o.name = s ? s.n : ''; o.unit = s ? s.unit : '';
      return o;
    });
    if (!yeni.length) return toast('Dosyada satır yok', 'error');
    rows.push(...yeni); yeni.forEach((r) => sel.add(r.id)); goster(); degisti(); render();
    const h = yeni.filter(hata).length;
    toast(`${yeni.length} satır alındı${h ? ` · ${h} satırda düzeltilecek bilgi var` : ''}`, h ? '' : 'success');
  });

  /* ---------- Oluştur ---------- */
  $$('main .card .input').forEach((el) => el.addEventListener('input', () => el.classList.remove('is-invalid')));
  $('#kur').addEventListener('focusout', () => { const n = parseNum($('#kur').value); if (n > 0) $('#kur').value = fmt4.format(n); });
  $('#btnOlustur').addEventListener('click', () => {
    const req = [['#isyeri', 'İşyeri Kodu'], ['#hareket', 'Hareket Kodu'], ['#para', 'Para Birimi'], ['#depo', 'İşyeri Depo Kodu'], ['#belgeTarihi', 'Belge Tarihi']];
    const miss = req.filter(([s]) => !$(s).value.trim());
    miss.forEach(([s]) => $(s).classList.add('is-invalid'));
    if (miss.length) { $(miss[0][0]).focus(); return toast('Zorunlu alanları doldurun: ' + miss.map((m) => m[1]).join(', '), 'error'); }
    if ($$('main .card .input.is-invalid').length) return toast('Hatalı alanları düzeltin', 'error');
    const kur = parseNum($('#kur').value);
    if (!(kur > 0)) { $('#kur').classList.add('is-invalid'); return toast('Kur sıfırdan büyük olmalı', 'error'); }
    const tarih = $('#belgeTarihi').value;
    const tk = window.TANIM && window.TANIM.tarihKural && window.TANIM.tarihKural('Fatura', tarih); if (tk) { $('#belgeTarihi').classList.add('is-invalid'); return toast(tk, 'error'); }
    if (tarih > today()) { $('#belgeTarihi').classList.add('is-invalid'); return toast('Belge tarihi bugünden sonra olamaz', 'error'); }
    const s = secili(), bozuk = s.filter(hata);
    if (bozuk.length) { odak(bozuk[0].id, 'tc'); return toast(`${bozuk.length} satırda eksik var; düzeltin ya da seçimini kaldırın`, 'error'); }
    const isy = $('#isyeri').value.trim();
    const list = D.load(), made = [];
    gruplar().forEach((g) => {
      const r0 = g[0], cari = D.TC[r0.tc] || D.addUretici(r0.tc, adSoyad(r0));
      const no = D.nextNo(list, tarih.slice(0, 4));
      const rec = { id: list.reduce((m, x) => Math.max(m, x.id), 0) + 1, isyeri: isy, hareket: $('#hareket').value.trim(), tarih, saat: nowTime(), no, seri: 'MSB', sira: String(+no.slice(7)), cari, para: $('#para').value.trim(), kur,
        tipi: 'Asıl', entKod: 'EMM-01', oz1: '', oz2: '', ...kodlar(r0.bagkur), yuv: 0, aciklama: 'Hızlı müstahsil girişi', not: '', durum: 'Hazır', iptalTarih: '',
        lines: g.map((r) => ({ tip: r.tip, depot: r.tip === 'Stok' ? $('#depo').value.trim() : '', code: r.kod, name: r.name, unit: r.unit, qty: r.qty, price: r.price })) };
      list.push(rec); made.push({ rec, ad: D.URETICI[cari], top: odenecek(g) });
    });
    D.save(list);
    const ids = new Set(s.map((r) => r.id)); rows = rows.filter((r) => !ids.has(r.id)); sel.clear(); persist(); render();
    const el = $('#sonuc');
    el.innerHTML = `${ic('check', '')}<div style="flex:1"><b>${made.length} müstahsil makbuzu oluşturuldu</b> · ${fmtDate(tarih)}<ul>${made.map((m) => `<li><a href="mustahsil.html?id=${m.rec.id}"><b>${m.rec.no}</b></a> · ${esc(m.ad)} · ${m.rec.lines.length} kalem · ödenecek ${money(m.top, m.rec.para)}</li>`).join('')}</ul></div><a class="btn btn--sm" href="mustahsil.html">Makbuz listesi</a>`;
    el.hidden = false; el.scrollIntoView({ block: 'center' });
    toast(`${made.length} makbuz oluşturuldu`, 'success');
  });

  /* ---------- Açılış ---------- */
  lk.setById('isyeri', 'ZDTEST'); lk.setById('hareket', 'MM-101'); lk.setById('para', 'TRY'); lk.setById('depo', 'DP003');
  lk.setById('borsa', 'BRS-02'); lk.setById('bagkur', 'BGK-1'); lk.setById('fon', 'FON-0');
  $('#tarBas').value = aralik.bas; $('#tarBit').value = aralik.bit; $('#belgeTarihi').value = today();
  $('#belgeTarihi').max = today();
  render(); shown.filter((r) => !hata(r)).forEach((r) => sel.add(r.id)); render();
  shell();
})();
