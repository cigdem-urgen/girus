/* =========================================================
   girus · Matbuu İrsaliye Dökümü
   Kriterlere uyan irsaliyeleri seçilen form tasarımında (A4 / A5 / fiyatlı)
   sayfa sayfa önizler; yazdırma (PDF), Excel ve XML dışa aktarma yapar.
   İrsaliyeler js/irsaliye-data.js'ten gelir (İrsaliye İşlemleri ile aynı kayıtlar).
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
  // Aynı ekran iki belge için çalışır: sayfa window.MATBUU ile fatura ayarını verir
  const CFG = Object.assign({
    doc: 'irsaliye', noun: 'irsaliye', nounGen: 'irsaliyenin', store: 'IRSALIYE', code: 'PSM4056', title: 'Matbuu İrsaliye Dökümü', file: 'matbuu-irsaliye',
    xmlRoot: 'Irsaliyeler', xmlItem: 'Irsaliye',
    rapor: { a4: 'Matbuu İrsaliye Dökümü (A4)', a5: 'Matbuu İrsaliye Dökümü (A5)', fiyat: 'Fiyatlı İrsaliye (A4)' },
  }, window.MATBUU || {});
  const D = window[CFG.store];
  const KDV = 0.2;
  const SABLON_KEY = 'girus.matbuuSablon.v1';

  /* ---------- Örnek listeler ---------- */
  const FIRMA = [{ v: 'ZDTEST', n: 'ZD TEST FİRMASI' }];
  const ISYERI = [{ v: 'ZDTEST', n: 'ZD TEST FİRMASI' }, { v: 'UYUM01', n: 'UYUMSOFT MERKEZ' }];
  // Hareket özel kodları: 1 = satış kanalı (kar merkezinden), 2 = bölge (cariden)
  const OZ1 = [{ v: 'MRK', n: 'Merkez Satış' }, { v: 'ONL', n: 'Online Satış' }, { v: 'BAY', n: 'Bayi Kanalı' }];
  const OZ1_KM = { KM01: 'MRK', KM02: 'ONL', KM03: 'BAY' };
  const OZ2 = [{ v: 'IST', n: 'İstanbul' }, { v: 'ANK', n: 'Ankara' }, { v: 'IZM', n: 'İzmir' }, { v: 'YD', n: 'Yurt Dışı' }];
  const CARI_INFO = {
    '120 1 001': { oz2: 'IST', adres: 'Kapalıçarşı Kuyumcular Cad. No:14 Fatih / İstanbul', vd: 'Beyazıt', vkn: '3210456789' },
    '120 1 002': { oz2: 'ANK', adres: 'Kızılay Atatürk Blv. No:88 Çankaya / Ankara', vd: 'Kavaklıdere', vkn: '6110238845' },
    '120 1 003': { oz2: 'IZM', adres: 'Kemeraltı Anafartalar Cad. No:203 Konak / İzmir', vd: 'Kemeraltı', vkn: '6230981127' },
    '120 1 004': { oz2: 'IST', adres: 'Bağdat Cad. No:311 Kadıköy / İstanbul', vd: 'Göztepe', vkn: '9870012354' },
    '120 1 005': { oz2: 'ANK', adres: 'Tunalı Hilmi Cad. No:47 Çankaya / Ankara', vd: 'Maltepe', vkn: '2950347761' },
    '120 1 006': { oz2: 'IZM', adres: 'Alsancak Kıbrıs Şehitleri Cad. No:9 Konak / İzmir', vd: 'Alsancak', vkn: '1040556723' },
    '120 1 010': { oz2: 'IST', adres: 'Nişantaşı Teşvikiye Cad. No:21 Şişli / İstanbul', vd: 'Şişli', vkn: '7310094482' },
    '120 2 001': { oz2: 'YD', adres: 'Königsallee 58, 40212 Düsseldorf / Almanya', vd: 'Yurt Dışı', vkn: '2222222222' },
    '120 3 001': { oz2: 'YD', adres: '1250 Broadway, New York NY 10001 / ABD', vd: 'Yurt Dışı', vkn: '2222222222' },
    '320 1 001': { oz2: 'IST', adres: 'İkitelli OSB Metal İş Sitesi 4. Blok No:12 Başakşehir / İstanbul', vd: 'İkitelli', vkn: '4580012239' },
    '320 1 002': { oz2: 'IST', adres: 'Dudullu OSB 2. Cad. No:6 Ümraniye / İstanbul', vd: 'Sarıgazi', vkn: '1980034416' },
  };
  // İletişim bilgileri (cari kartından): Mail ve WhatsApp gönderiminde listelenir
  const ILETISIM = {
    '120 1 001': ['muhasebe@elmasbijuteri.com.tr', '0532 418 22 61'], '120 1 002': ['siparis@lalebijuteri.com.tr', '0533 702 14 90'],
    '120 1 003': ['satinalma@mavitaki.com.tr', '0542 315 67 08'], '120 1 004': ['fatura@yildizaksesuar.com.tr', '0505 641 33 12'],
    '120 1 005': ['info@defnemucevherat.com.tr', '0535 228 90 47'], '120 1 006': ['muhasebe@atlasmoda.com.tr', '0544 507 11 83'],
    '120 1 010': ['siparis@pembebijuteri.com.tr', '0530 911 42 75'], '120 2 001': ['einkauf@bellabijoux.de', '0049 211 556 78'],
    '120 3 001': ['purchasing@coralaccessories.com', '001 212 555 01'], '320 1 001': ['satis@tedarikci1.com.tr', '0216 444 12 12'],
    '320 1 002': ['satis@celiktaki.com.tr', '0216 528 40 40'],
  };
  const ICERDEN = ['muhasebe@zdtest.com.tr', 'lojistik@zdtest.com.tr', 'satis@zdtest.com.tr'];
  const oz1Of = (r) => OZ1_KM[r.km] || ({ Sipariş: 'ONL', İrsaliye: 'MRK', Elle: 'BAY' })[r.kaynak] || '';
  const oz2Of = (r) => (CARI_INFO[r.cari] || {}).oz2 || '';
  const RAPOR = CFG.rapor;

  let shown = [];
  let lastRun = null;

  function optionsOf(key) {
    switch (key) {
      case 'firma': return FIRMA;
      case 'isyeri': return ISYERI;
      case 'oz1': return OZ1;
      case 'oz2': return OZ2;
      case 'cariBas': case 'cariBit': return Object.entries(D.CARI).sort((a, b) => a[0].localeCompare(b[0])).map(([v, n]) => ({ v, n }));
      case 'hareket': return Object.entries(D.HAREKET).map(([v, n]) => ({ v, n }));
      case 'mKime': case 'mCc': case 'mBcc': {
        const caris = [...new Set(shown.map((r) => r.cari))];
        return caris.filter((c) => ILETISIM[c]).map((c) => ({ v: ILETISIM[c][0], n: D.CARI[c] || c })).concat(ICERDEN.map((v) => ({ v, n: 'ZD TEST FİRMASI' })));
      }
      case 'waTel': return [...new Set(shown.map((r) => r.cari))].filter((c) => ILETISIM[c] && ILETISIM[c][1].startsWith('05')).map((c) => ({ v: ILETISIM[c][1], n: D.CARI[c] || c }));
      default: return [];
    }
  }

  /* ---------- Bildirim ---------- */
  const toastEl = $('#toast');
  function toast(msg, kind) {
    toastEl.textContent = msg;
    toastEl.className = 'toast is-visible' + (kind ? ' is-' + kind : '');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => toastEl.classList.remove('is-visible'), 3200);
  }

  /* ---------- Sarı alanlar ---------- */
  const menu = $('#lkMenu');
  let lkInput = null, lkItems = [], lkActive = 0;
  function openList(input) {
    const typed = input.dataset.typed === '1' && !input.dataset.free ? norm(input.value.trim()) : '';
    lkItems = optionsOf(input.dataset.lk || input.id).filter((o) => !typed || norm(o.v).includes(typed) || norm(o.n).includes(typed));
    if (!lkItems.length) { closeList(); if (!typed) toast('Listede kayıt yok'); return; }
    lkInput = input; lkActive = 0;
    menu.innerHTML = lkItems.map((o, i) => `<button type="button" role="option" data-i="${i}" class="${i ? '' : 'is-active'}"><b>${esc(o.v)}</b><span>${esc(o.n)}</span></button>`).join('');
    const r = input.closest('.input-group').getBoundingClientRect();
    Object.assign(menu.style, { left: `${r.left}px`, top: `${r.bottom + 4}px`, minWidth: `${Math.max(r.width, 280)}px`, display: 'block' });
    menu.hidden = false;
  }
  function closeList() { menu.hidden = true; menu.style.display = ''; lkInput = null; }
  const mark = () => $$('button', menu).forEach((b, i) => { b.classList.toggle('is-active', i === lkActive); if (i === lkActive) b.scrollIntoView({ block: 'nearest' }); });
  function pick(i) { const inp = lkInput, o = lkItems[i]; closeList(); setPicked(inp, o); inp.focus(); }
  function setPicked(inp, o) {
    if (inp.dataset.free === 'mail' && o) {
      const cur = splitMails(inp.value);
      if (!cur.includes(o.v)) cur.push(o.v);
      inp.value = cur.join('; '); inp.classList.remove('is-invalid'); return;
    }
    inp.value = o ? o.v : ''; inp.dataset.typed = ''; inp.classList.remove('is-invalid');
    const nm = $(`[data-lk-name="${inp.id}"]`);
    if (nm) nm.value = o ? o.n : '';
  }
  menu.addEventListener('mousedown', (e) => e.preventDefault());
  menu.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) pick(+b.dataset.i); });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lk-btn]');
    if (b) { const inp = document.getElementById(b.dataset.lkBtn); inp.dataset.typed = ''; inp.focus(); openList(inp); return; }
    if (!e.target.closest('#lkMenu')) closeList();
  });
  document.addEventListener('input', (e) => {
    const inp = e.target.closest('[data-lk]');
    if (!inp) return;
    inp.dataset.typed = '1'; inp.classList.remove('is-invalid');
    const nm = $(`[data-lk-name="${inp.id}"]`);
    if (nm) nm.value = '';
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
    toast(`"${inp.value.trim()}" listede yok`, 'error');
  });

  /* ---------- Kriterler ---------- */
  const CRIT = ['firma', 'isyeri', 'cariBas', 'cariBit', 'hareket', 'oz1', 'oz2', 'tarihBas', 'tarihBit', 'noBas', 'noBit'].filter((k) => document.getElementById(k));
  const readCrit = () => Object.fromEntries(CRIT.map((k) => [k, $('#' + k).value.trim()]));
  function writeCrit(c) {
    CRIT.forEach((k) => {
      const el = $('#' + k); el.value = c[k] || ''; el.classList.remove('is-invalid');
      const list = optionsOf(k);
      if (list.length) setPicked(el, list.find((o) => o.v === el.value) || (el.value ? { v: el.value, n: '' } : null));
    });
  }

  function validate() {
    const c = readCrit();
    const miss = [];
    [['firma', 'Firma'], ['isyeri', 'İş Yeri'], ['tarihBas', 'Tarih'], ['tarihBit', 'Tarih']].forEach(([k, l]) => {
      if (!c[k]) { $('#' + k).classList.add('is-invalid'); if (!miss.includes(l)) miss.push(l); }
    });
    if (miss.length) { toast('Zorunlu alanları doldurun: ' + miss.join(', '), 'error'); return null; }
    if ($$('[data-lk].is-invalid').length) { toast('Listede olmayan değerleri düzeltin', 'error'); return null; }
    if (c.tarihBas > c.tarihBit) { $('#tarihBit').classList.add('is-invalid'); toast('Bitiş tarihi başlangıçtan önce olamaz', 'error'); return null; }
    if (c.cariBas && c.cariBit && c.cariBas > c.cariBit) { $('#cariBit').classList.add('is-invalid'); toast('Bitiş cari kodu başlangıçtan küçük olamaz', 'error'); return null; }
    if (c.noBas && c.noBit && c.noBas > c.noBit) { $('#noBit').classList.add('is-invalid'); toast('Bitiş belge no başlangıçtan küçük olamaz', 'error'); return null; }
    return c;
  }

  function run(silent) {
    const c = validate();
    if (!c) return;
    shown = D.load().filter((r) => r.isyeri === c.isyeri && r.tarih >= c.tarihBas && r.tarih <= c.tarihBit
      && (!c.noBas || r.no >= c.noBas) && (!c.noBit || r.no <= c.noBit)
      && (!c.oz1 || oz1Of(r) === c.oz1) && (!c.oz2 || oz2Of(r) === c.oz2) && r.durum !== 'İptal'
      && (!c.cariBas || r.cari >= c.cariBas) && (!c.cariBit || r.cari <= c.cariBit) && (!c.hareket || r.hareket === c.hareket))
      .sort((a, b) => a.tarih.localeCompare(b.tarih) || a.no.localeCompare(b.no));
    lastRun = new Date();
    render();
    if (!silent) toast(shown.length ? `${shown.length} ${CFG.noun} önizlemeye hazırlandı` : `Kriterlere uyan ${CFG.noun} yok`);
  }

  /* ---------- Önizleme ---------- */
  const firmaAdi = () => (FIRMA.find((f) => f.v === $('#firma').value) || FIRMA[0]).n;
  // Tutarı yazıyla: "Yalnız bin yüz kırk Türk Lirası" (fatura altında)
  function words(n) {
    const B = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'], O = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
    const three = (x) => { const y = Math.floor(x / 100), o = Math.floor((x % 100) / 10), b = x % 10; return [y ? (y > 1 ? B[y] + ' ' : '') + 'yüz' : '', O[o], B[b]].filter(Boolean).join(' '); };
    if (!n) return 'sıfır';
    const parts = [[1e9, 'milyar'], [1e6, 'milyon'], [1e3, 'bin'], [1, '']];
    const out = [];
    parts.forEach(([d, w]) => { const k = Math.floor(n / d) % 1000; if (k) out.push([d === 1e3 && k === 1 ? '' : three(k), w].filter(Boolean).join(' ')); });
    return out.join(' ');
  }
  const CUR_W = { TRY: ['Türk Lirası', 'kuruş'], USD: ['ABD Doları', 'sent'], EUR: ['Avro', 'sent'] };
  const yaziyla = (v, cur) => { const t = Math.floor(v + 1e-6), k = Math.round((v - t) * 100), w = CUR_W[cur] || [cur, '']; return `Yalnız ${words(t)} ${w[0]}${k ? ` ${words(k)} ${w[1]}` : ''}`; };

  function pageFatura(r, mode) {
    const ci = CARI_INFO[r.cari] || {};
    const mal = D.net(r), kdv = mal * KDV, genel = mal + kdv;
    const alis = (r.tip || D.tipOf(r.hareket)) === 'Alış';
    const lines = r.lines.map((l, i) => `<tr><td class="num">${i + 1}</td><td>${esc(l.code)}</td><td>${esc(l.name)}</td><td class="num">${fmt2.format(l.qty)}</td><td>${esc(l.unit)}</td><td class="num">${fmt2.format(l.price)}</td><td class="num">%20</td><td class="num">${money(l.qty * l.price, r.para)}</td></tr>`).join('');
    const pad = Math.max(0, (mode === 'a5' ? 4 : 10) - r.lines.length);
    const blank = '<tr class="mi-blank"><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>'.repeat(pad);
    const doviz = r.para !== 'TRY';
    return `<article class="mi-page mi-page--${mode === 'a5' ? 'a5' : 'a4'}" id="pg-${r.id}" data-id="${r.id}">
      <header class="mi-page__head">
        <div><b>${esc(firmaAdi())}</b><span>Örnek Mah. Deneme Cad. No:1 Ataşehir / İstanbul</span><span>Ataşehir V.D. · 1234567890</span></div>
        <div class="mi-page__title"><b>${CFG.baslik || (alis ? 'ALIŞ FATURASI' : 'SATIŞ FATURASI')}</b>
          <dl><dt>Seri / Sıra</dt><dd>${esc(r.no.slice(0, 3))} ${esc(r.no.slice(3))}</dd><dt>${CFG.tarihAd || 'Fatura Tarihi'}</dt><dd>${fmtDate(r.tarih)}</dd>
          ${CFG.ek ? CFG.ek(r).map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b || '—')}</dd>`).join('') : `<dt>Vade Tarihi</dt><dd>${fmtDate(r.vade)}</dd><dt>İrsaliye No</dt><dd>${esc(r.irs || '—')}</dd>`}${doviz ? `<dt>Döviz / Kur</dt><dd>${esc(r.para)} · ${new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 4 }).format(r.kur)}</dd>` : ''}</dl></div>
      </header>
      <section class="mi-page__cari">
        <span>Sayın</span><b>${esc(D.CARI[r.cari] || r.cari)}</b><span>${esc(ci.adres || '')}</span>
        <span>${esc(ci.vd || '')} V.D. · ${esc(ci.vkn || '')} · Cari Kodu ${esc(r.cari)}</span>
      </section>
      <table class="mi-page__lines"><thead><tr><th class="num">Sıra</th><th>Stok Kodu</th><th>Mal / Hizmet</th><th class="num">Miktar</th><th>Birim</th><th class="num">Birim Fiyat</th><th class="num">KDV</th><th class="num">Tutar</th></tr></thead>
        <tbody>${lines}${blank}</tbody></table>
      <div class="mi-page__tot"><span>Mal / Hizmet Tutarı</span><b>${money(mal, r.para)}</b><span>Hesaplanan KDV %20</span><b>${money(kdv, r.para)}</b><span>Ödenecek Tutar</span><b>${money(genel, r.para)}</b>${doviz ? `<span>TL Karşılığı</span><b>${money(genel * r.kur)}</b>` : ''}</div>
      <p class="mi-page__words">${esc(yaziyla(genel, r.para))}</p>
      <footer class="mi-page__sign"><div><span>Teslim Alan</span><i></i></div><div><span>Kaşe / İmza</span><i></i></div></footer>
    </article>`;
  }

  function page(r, mode) {
    if (CFG.doc === 'fatura') return pageFatura(r, mode);
    const ci = CARI_INFO[r.cari] || {};
    const fiyat = mode === 'fiyat';
    const mal = r.lines.reduce((s, l) => s + l.qty * l.price, 0);
    const miktar = r.lines.reduce((s, l) => s + l.qty, 0);
    const lines = r.lines.map((l, i) => `<tr><td class="num">${i + 1}</td><td>${esc(l.code)}</td><td>${esc(l.name)}</td><td class="num">${fmt2.format(l.qty)}</td><td>${esc(l.unit)}</td>${fiyat ? `<td class="num">${fmt2.format(l.price)}</td><td class="num">${money(l.qty * l.price, r.para)}</td>` : ''}</tr>`).join('');
    const pad = Math.max(0, (mode === 'a5' ? 4 : 10) - r.lines.length);
    const blank = `<tr class="mi-blank"><td></td><td></td><td></td><td></td><td></td>${fiyat ? '<td></td><td></td>' : ''}</tr>`.repeat(pad);
    return `<article class="mi-page mi-page--${mode === 'a5' ? 'a5' : 'a4'}" id="pg-${r.id}" data-id="${r.id}">
      <header class="mi-page__head">
        <div><b>${esc(firmaAdi())}</b><span>Örnek Mah. Deneme Cad. No:1 Ataşehir / İstanbul</span><span>Ataşehir V.D. · 1234567890</span></div>
        <div class="mi-page__title"><b>${r.hareket === 'IRS-201' ? 'ALIŞ İRSALİYESİ' : r.hareket === 'IRS-105' ? 'İADE İRSALİYESİ' : 'SEVK İRSALİYESİ'}</b>
          <dl><dt>Seri / Sıra</dt><dd>${esc(r.no.slice(0, 3))} ${esc(r.no.slice(3))}</dd><dt>Düzenleme Tarihi</dt><dd>${fmtDate(r.tarih)}</dd>
          <dt>Fiili Sevk</dt><dd>${fmtDate(r.tarih)} ${esc(r.saat)}</dd><dt>Hareket</dt><dd>${esc(D.HAREKET[r.hareket] || r.hareket)}</dd></dl></div>
      </header>
      <section class="mi-page__cari">
        <span>Sayın</span><b>${esc(D.CARI[r.cari] || r.cari)}</b><span>${esc(ci.adres || '')}</span>
        <span>${esc(ci.vd || '')} V.D. · ${esc(ci.vkn || '')} · Cari Kodu ${esc(r.cari)}</span>
      </section>
      <table class="mi-page__lines"><thead><tr><th class="num">Sıra</th><th>Stok Kodu</th><th>Mal / Hizmet</th><th class="num">Miktar</th><th>Birim</th>${fiyat ? '<th class="num">Birim Fiyat</th><th class="num">Tutar</th>' : ''}</tr></thead>
        <tbody>${lines}${blank}</tbody>
        <tfoot><tr><td colspan="3">Toplam ${r.lines.length} kalem</td><td class="num">${fmt2.format(miktar)}</td><td></td>${fiyat ? `<td></td><td class="num">${money(mal, r.para)}</td>` : ''}</tr></tfoot></table>
      ${fiyat ? `<div class="mi-page__tot"><span>Mal Tutarı</span><b>${money(mal, r.para)}</b><span>KDV %20</span><b>${money(mal * KDV, r.para)}</b><span>Genel Toplam</span><b>${money(mal * (1 + KDV), r.para)}</b></div>` : ''}
      <footer class="mi-page__sign"><div><span>Teslim Eden</span><i></i></div><div><span>Teslim Alan</span><i></i></div></footer>
    </article>`;
  }

  function render() {
    const mode = $('#raporDosya').value;
    $('#miCount').textContent = `${shown.length} belge`;
    $('#miStamp').textContent = lastRun ? `${RAPOR[mode]} · ${lastRun.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })} itibarıyla` : '';
    $('#miIndex').hidden = !shown.length;
    $('#miIndex').innerHTML = shown.map((r, i) => `<button type="button" class="${i ? '' : 'is-active'}" data-go="${r.id}"><b>${esc(r.no)}</b><span>${esc(D.CARI[r.cari] || r.cari)}</span><small>${fmtDate(r.tarih)} · ${CFG.doc === 'fatura' ? money(D.total(r), r.para) : `${r.lines.length} kalem`}</small></button>`).join('');
    $('#miPages').innerHTML = shown.length ? shown.map((r) => page(r, mode)).join('') : '<div class="empty-state"><strong>Kayıt yok</strong></div>';
  }

  $('#miIndex').addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]'); if (!b) return;
    $$('#miIndex button').forEach((x) => x.classList.toggle('is-active', x === b));
    $('#pg-' + b.dataset.go).scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('#raporDosya').addEventListener('change', () => { if (lastRun) render(); });
  ['#btnGoruntule', '#btnGoruntule2'].forEach((s) => $(s).addEventListener('click', () => run(false)));
  $('.page').addEventListener('keydown', (e) => { if (e.key === 'Enter' && menu.hidden && e.target.matches('.form-flow .input')) { e.preventDefault(); run(false); } });
  $('#btnTemizle').addEventListener('click', () => {
    writeCrit({ firma: 'ZDTEST', isyeri: 'ZDTEST', tarihBas: monthStart(), tarihBit: today() });
    $('#sablon').value = '';
    toast('Kriterler varsayılana döndü');
  });

  /* ---------- Otomatik yenile ---------- */
  let timer = null;
  $('#otoYenile').addEventListener('change', (e) => {
    clearInterval(timer);
    if (e.target.checked) { timer = setInterval(() => run(true), 60000); toast('Önizleme her dakika yenilenecek'); }
    else toast('Otomatik yenileme kapatıldı');
  });

  /* ---------- Filtre şablonları ---------- */
  const loadSablon = () => { try { return JSON.parse(localStorage.getItem(SABLON_KEY) || '[]'); } catch (e) { return []; } };
  const saveSablon = (l) => { try { localStorage.setItem(SABLON_KEY, JSON.stringify(l)); } catch (e) { /* yoksay */ } };
  function fillSablon(sel = '') {
    $('#sablon').innerHTML = '<option value="">Şablon seçilmedi</option>' + loadSablon().map((s) => `<option value="${esc(s.name)}"${s.name === sel ? ' selected' : ''}>${esc(s.name)}</option>`).join('');
  }
  const closeMenus = () => $$('.dropdown.is-open').forEach((d) => d.classList.remove('is-open'));
  $('#btnSablonKaydet').addEventListener('click', () => {
    closeMenus();
    const c = validate(); if (!c) return;
    const parts = [`${fmtDate(c.tarihBas).slice(0, 5)}–${fmtDate(c.tarihBit).slice(0, 5)}`, c.isyeri, c.oz1, c.oz2].filter(Boolean);
    const name = parts.join(' · ');
    const l = loadSablon().filter((s) => s.name !== name);
    l.push({ name, crit: c, rapor: $('#raporDosya').value });
    saveSablon(l); fillSablon(name);
    toast(`Şablon kaydedildi: ${name}`, 'success');
  });
  $('#btnSablonSil').addEventListener('click', () => {
    closeMenus();
    const name = $('#sablon').value;
    if (!name) return toast('Silinecek şablonu seçin', 'error');
    saveSablon(loadSablon().filter((s) => s.name !== name)); fillSablon();
    toast(`Şablon silindi: ${name}`);
  });
  $('#sablon').addEventListener('change', (e) => {
    const s = loadSablon().find((x) => x.name === e.target.value);
    if (!s) return;
    writeCrit(s.crit); $('#raporDosya').value = s.rapor || 'a4';
    run(false);
  });

  /* ---------- Dışa aktar ---------- */
  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const xmlEsc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
  $$('[data-export]').forEach((b) => b.addEventListener('click', () => {
    closeMenus();
    if (!shown.length) return toast('Önce Görüntüle ile önizleme hazırlayın', 'error');
    const k = b.dataset.export, stamp = new Date().toISOString().slice(0, 10);
    if (k === 'pdf') { toast('Yazdırma penceresinde "PDF olarak kaydet"i seçin'); return setTimeout(() => window.print(), 300); }
    if (k === 'excel') {
      const head = ['Belge No', 'Tarih', 'Hareket', 'Cari Kodu', 'Cari Adı', 'Sıra', 'Stok Kodu', 'Stok Adı', 'Miktar', 'Birim', 'Birim Fiyat', 'Döviz'];
      const rows = shown.flatMap((r) => r.lines.map((l, i) => [r.no, fmtDate(r.tarih), r.hareket, r.cari, D.CARI[r.cari] || '', i + 1, l.code, l.name, fmt2.format(l.qty), l.unit, fmt2.format(l.price), r.para]));
      const csv = [head, ...rows].map((x) => x.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\r\n');
      download(`${CFG.file}-${stamp}.csv`, '\ufeff' + csv, 'text/csv;charset=utf-8');
    } else {
      const dis = k === 'xmlDis';
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<${CFG.xmlRoot} rapor="${xmlEsc(RAPOR[$('#raporDosya').value])}">\n` + shown.map((r) => `  <${CFG.xmlItem} no="${xmlEsc(r.no)}" tarih="${r.tarih}" hareket="${xmlEsc(r.hareket)}" doviz="${r.para}">\n    <Cari kod="${xmlEsc(r.cari)}">${xmlEsc(D.CARI[r.cari] || '')}</Cari>\n`
        + r.lines.map((l, i) => `    <Kalem sira="${i + 1}" stokKodu="${xmlEsc(l.code)}" miktar="${l.qty}" birim="${xmlEsc(l.unit)}" birimFiyat="${l.price}">${xmlEsc(l.name)}</Kalem>`).join('\n') + '\n  </Irsaliye>').join('\n') + '\n</Irsaliyeler>\n';
      download(`${dis ? 'dis-kaynak-' : ''}${CFG.file}-${stamp}.xml`, xml, 'application/xml');
    }
    toast(k === 'xmlDis' ? `Dış kaynak XML'i oluşturuldu · ${shown.length} ${CFG.noun}` : `${shown.length} ${CFG.noun} ${k === 'excel' ? 'Excel' : 'XML'} olarak indirildi`, 'success');
  }));

  /* ---------- Mail ve WhatsApp gönderme ----------
     Prototipte gönderim yapılmaz; doğrulama sonrası gönderildi bildirimi gösterilir. */
  const splitMails = (v) => String(v || '').split(/[;,\s]+/).map((x) => x.trim()).filter(Boolean);
  const MAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const me = () => ($('.user__name')?.textContent || 'Kullanıcı').trim();
  const backdropS = $('#miBackdrop');
  let openSend = null;
  const rangeText = () => `${fmtDate($('#tarihBas').value)} – ${fmtDate($('#tarihBit').value)}`;
  const stampFile = () => new Date().toISOString().slice(0, 10);
  function openDrawer(el) {
    closeMenus();
    if (!shown.length) return toast('Önce Görüntüle ile önizleme hazırlayın', 'error');
    openSend = el; el.hidden = false; backdropS.hidden = false;
    requestAnimationFrame(() => { el.classList.add('is-open'); backdropS.classList.add('is-open'); });
  }
  function closeDrawer() {
    const el = openSend; if (!el) return;
    openSend = null; el.classList.remove('is-open'); backdropS.classList.remove('is-open');
    setTimeout(() => { el.hidden = true; backdropS.hidden = true; }, 200);
  }
  const cariMails = () => [...new Set(shown.map((r) => r.cari))].filter((c) => ILETISIM[c]).map((c) => ILETISIM[c][0]);
  function openMail() {
    openDrawer($('#mailDrawer'));
    if (!openSend) return;
    const rapor = RAPOR[$('#raporDosya').value];
    $('#mailSub').textContent = `${shown.length} ${CFG.noun} · ${rapor}`;
    ['#mKime', '#mCc', '#mBcc'].forEach((s) => { $(s).value = ''; $(s).classList.remove('is-invalid'); });
    $('#mCariSec').checked = false;
    $('#mKonu').value = `${rapor} · ${rangeText()}`; $('#mKonu').classList.remove('is-invalid');
    $('#mAciklama').value = `Merhaba,\n\nEkte ${rangeText()} tarihli ${shown.length} ${CFG.nounGen} matbu dökümü yer almaktadır.\n\nİyi çalışmalar,\n${me()}`;
    const f = stampFile();
    $('#mEkler').innerHTML = [[`${CFG.file}-${f}.pdf`, `${shown.length} sayfa`, true], [`${CFG.file}-${f}.csv`, 'Excel', false], [`${CFG.file}-${f}.xml`, 'XML', false]]
      .map(([n, d, on], i) => `<tr><td class="col-check"><input type="checkbox" class="check" data-ek="${i}" ${on ? 'checked' : ''} aria-label="${esc(n)} ekle"></td><td><div class="rp-att-name"><svg class="ic ic--sm"><use href="#i-file"/></svg><b>${esc(n)}</b></div></td><td>${esc(d)}</td></tr>`).join('');
    setTimeout(() => $('#mKime').focus(), 220);
  }
  $('#mCariSec').addEventListener('change', (e) => {
    const k = $('#mKime'), list = cariMails();
    const cur = splitMails(k.value).filter((m) => !list.includes(m));
    k.value = (e.target.checked ? [...list, ...cur] : cur).join('; ');
    k.classList.remove('is-invalid');
    if (e.target.checked) toast(`${list.length} carinin e-posta adresi eklendi`);
  });
  $('#mGonder').addEventListener('click', () => {
    const bad = [];
    const k = splitMails($('#mKime').value);
    if (!k.length) { $('#mKime').classList.add('is-invalid'); $('#mKime').focus(); return toast('Zorunlu alanları doldurun: Kime', 'error'); }
    [['#mKime', 'Kime'], ['#mCc', 'CC'], ['#mBcc', 'BCC']].forEach(([s, l]) => { if (splitMails($(s).value).some((m) => !MAIL_RE.test(m))) { $(s).classList.add('is-invalid'); bad.push(l); } });
    if (bad.length) return toast(`Geçersiz e-posta adresi: ${bad.join(', ')}`, 'error');
    if (!$('#mKonu').value.trim()) { $('#mKonu').classList.add('is-invalid'); $('#mKonu').focus(); return toast('Zorunlu alanları doldurun: Konu', 'error'); }
    const ek = $$('#mEkler [data-ek]:checked').length;
    if (!ek) return toast('En az bir ek dosya seçin', 'error');
    const n = k.length + splitMails($('#mCc').value).length + splitMails($('#mBcc').value).length;
    closeDrawer();
    toast(`Mail gönderildi · ${n} alıcı · ${ek} ek`, 'success');
  });
  const telFmt = (v) => { const d = v.replace(/\D/g, '').slice(0, 11); return [d.slice(0, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)].filter(Boolean).join(' '); };
  function openWa() {
    openDrawer($('#waDrawer'));
    if (!openSend) return;
    $('#waSub').textContent = `${shown.length} ${CFG.noun} · ${RAPOR[$('#raporDosya').value]} (PDF bağlantısı)`;
    $('#waTel').value = ''; $('#waTel').classList.remove('is-invalid');
    const token = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);
    $('#waMesaj').value = `${me()} → ${RAPOR[$('#raporDosya').value]} PDF (${rangeText()}, ${shown.length} ${CFG.noun}):\nhttps://rapor.girus.example/indir/${token}`;
    setTimeout(() => $('#waTel').focus(), 220);
  }
  $('#waTel').addEventListener('input', (e) => { const el = e.target; el.value = telFmt(el.value); el.classList.remove('is-invalid'); });
  $('#waGonder').addEventListener('click', () => {
    const t = $('#waTel'), d = t.value.replace(/\D/g, '');
    if (!d) { t.classList.add('is-invalid'); t.focus(); return toast('Zorunlu alanları doldurun: Telefon', 'error'); }
    if (!/^05\d{9}$/.test(d)) { t.classList.add('is-invalid'); t.focus(); return toast('Telefon 05XX XXX XX XX biçiminde olmalı', 'error'); }
    if (!$('#waMesaj').value.trim()) { $('#waMesaj').classList.add('is-invalid'); return toast('Mesaj boş olamaz', 'error'); }
    closeDrawer();
    toast(`WhatsApp mesajı gönderildi · ${t.value}`, 'success');
  });
  $$('.mi-send input, .mi-send textarea').forEach((el) => el.addEventListener('input', () => el.classList.remove('is-invalid')));
  $$('[data-send]').forEach((b) => b.addEventListener('click', () => (b.dataset.send === 'mail' ? openMail() : openWa())));
  $$('.mi-send [data-close]').forEach((b) => b.addEventListener('click', closeDrawer));
  backdropS.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (e) => { if (e.key !== 'Escape' || !openSend) return; if (!menu.hidden) closeList(); else closeDrawer(); });
  $('#btnEkranBilgisi').addEventListener('click', () => { closeMenus(); toast(`Ekran kodu ${CFG.code} · ${CFG.title}`); });

  /* ---------- Kabuk ---------- */
  $$('[data-soon]').forEach((b) => b.addEventListener('click', () => { toast(`${b.dataset.soon} · bu özellik prototipte henüz yok`); closeMenus(); }));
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

  // Başlangıç: firma/işyeri ZDTEST, bu ayın başından bugüne; önizleme hazır gelir
  function today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  const monthStart = () => today().slice(0, 8) + '01';
  fillSablon();
  writeCrit({ firma: 'ZDTEST', isyeri: 'ZDTEST', tarihBas: monthStart(), tarihBit: today() });
  run(true);
})();
