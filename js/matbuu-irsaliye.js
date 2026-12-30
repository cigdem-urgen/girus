/* =========================================================
   girus · Matbuu İrsaliye Dökümü
   Kriterlere uyan belgeleri seçilen form dizaynında sayfa sayfa önizler; yazdırır, Excel ve XML'e aktarır, gönderir.
   "Matbu kâğıt" dizaynı yalnız verileri basar: başlık, çizgi ve logo önceden basılı kâğıttadır.
   Yazdırma, dışa aktarma ve gönderim yalnız işaretli belgeleri kapsar.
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
  const KDV = 0.2, r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100, tamam = (n) => fmt2.format(n || 0).replace(/,00$/, '');
  const git = (k) => document.getElementById(k), HIZA_KEY = 'girus.matbuHiza.v1', DIZAYN_KEY = 'girus.matbuDizayn.v1';
  const oku = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, yaz = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* yoksay */ } };
  const SABLON_KEY = CFG.file === 'matbuu-irsaliye' ? 'girus.matbuuSablon.v1' : `girus.sablon.${CFG.file}.v1`;

  /* ---------- Örnek listeler ---------- */
  const FIRMA = [{ v: 'ZDTEST', n: 'ZD TEST FİRMASI' }];
  const ISYERI = ((l) => { const T = window.TANIM, y = T && T.isyerleri ? T.isyerleri() : []; return [...y, ...l.filter((x) => !y.some((i) => i.v === x.v))]; })([{ v: 'ZDTEST', n: 'ZD TEST FİRMASI' }, { v: 'UYUM01', n: 'UYUMSOFT MERKEZ' }]);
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
  const secim = new Set(), secili = () => shown.filter((r) => secim.has(r.id));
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
        const caris = [...new Set(secili().map((r) => r.cari))];
        return caris.filter((c) => ILETISIM[c]).map((c) => ({ v: ILETISIM[c][0], n: D.CARI[c] || c })).concat(ICERDEN.map((v) => ({ v, n: 'ZD TEST FİRMASI' })));
      }
      case 'waTel': return [...new Set(secili().map((r) => r.cari))].filter((c) => ILETISIM[c] && ILETISIM[c][1].startsWith('05')).map((c) => ({ v: ILETISIM[c][1], n: D.CARI[c] || c }));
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
  // data-multi alanlarda birden çok kod seçilir; değer "KOD1, KOD2" olarak yazılır
  const kodlar = (v) => (Array.isArray(v) ? v : String(v || '').split(/[,;]\s*/)).filter(Boolean);
  function cokYaz(inp, L) { inp.value = L.join(', '); inp.dataset.typed = ''; if (L.length) inp.classList.remove('is-invalid'); const nm = $(`[data-lk-name="${inp.id}"]`), ops = optionsOf(inp.dataset.lk); if (nm) nm.value = L.length ? L.map((v) => (ops.find((o) => o.v === v) || { n: v }).n).join(', ') : ''; }
  function openList(input) {
    const typed = input.dataset.typed === '1' && !input.dataset.free ? norm(input.value.trim()) : '';
    lkItems = optionsOf(input.dataset.lk || input.id).filter((o) => !typed || norm(o.v).includes(typed) || norm(o.n).includes(typed));
    if (!lkItems.length) { closeList(); if (!typed) toast('Listede kayıt yok'); return; }
    lkActive = lkInput === input ? Math.min(lkActive, lkItems.length - 1) : 0; lkInput = input;
    menu.innerHTML = lkItems.map((o, i) => `<button type="button" role="option" data-i="${i}" class="${i === lkActive ? 'is-active' : ''}"${input.dataset.multi !== undefined ? ` aria-selected="${kodlar(input.value).includes(o.v)}"` : ''}>${input.dataset.multi !== undefined ? `<i class="mi-tik${kodlar(input.value).includes(o.v) ? ' is-on' : ''}" aria-hidden="true"></i>` : ''}<b>${esc(o.v)}</b><span>${esc(o.n)}</span></button>`).join('');
    const r = input.closest('.input-group').getBoundingClientRect();
    Object.assign(menu.style, { left: `${r.left}px`, top: `${r.bottom + 4}px`, minWidth: `${Math.max(r.width, 280)}px`, display: 'block' });
    menu.hidden = false;
  }
  function closeList() { menu.hidden = true; menu.style.display = ''; lkInput = null; }
  const mark = () => $$('button', menu).forEach((b, i) => { b.classList.toggle('is-active', i === lkActive); if (i === lkActive) b.scrollIntoView({ block: 'nearest' }); });
  function pick(i) { const inp = lkInput, o = lkItems[i]; if (inp.dataset.multi !== undefined) { const L = kodlar(inp.value); cokYaz(inp, L.includes(o.v) ? L.filter((x) => x !== o.v) : [...L, o.v]); lkActive = i; inp.focus(); return openList(inp); } closeList(); setPicked(inp, o); inp.focus(); }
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
    if (e.target.matches && e.target.matches('[data-multi]')) return openList(e.target);
    if (b) { const inp = document.getElementById(b.dataset.lkBtn); inp.dataset.typed = ''; inp.focus(); openList(inp); return; }
    if (e.target.isConnected && !e.target.closest('#lkMenu')) closeList();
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
    else if (e.key === 'Tab' && isOpen) closeList();
    else if ((e.key === 'Enter' || (e.key === ' ' && inp.dataset.multi !== undefined)) && isOpen) { e.preventDefault(); pick(lkActive); }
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
      const el = $('#' + k); el.classList.remove('is-invalid'); if (el.dataset.multi !== undefined) return cokYaz(el, kodlar(c[k])); el.value = c[k] || '';
      const list = optionsOf(k);
      if (list.length) setPicked(el, list.find((o) => o.v === el.value) || (el.value ? { v: el.value, n: '' } : null));
    });
  }

  function validate() {
    if ($('.mi-duzen').classList.contains('is-genis') && !lastRun) git('btnKrit').click();
    const c = readCrit();
    const miss = [];
    [['firma', 'Firma'], ['isyeri', 'İş Yeri'], ['tarihBit', 'Bitiş Tarihi']].forEach(([k, l]) => {
      if (!c[k]) { $('#' + k).classList.add('is-invalid'); if (!miss.includes(l)) miss.push(l); }
    });
    if (miss.length) { toast('Zorunlu alanları doldurun: ' + miss.join(', '), 'error'); return null; }
    if ($$('[data-lk].is-invalid').length) { toast('Listede olmayan değerleri düzeltin', 'error'); return null; }
    // Başlangıç ve bitiş ters girildiyse yer değiştirir
    [['tarihBas', 'tarihBit'], ['cariBas', 'cariBit'], ['noBas', 'noBit']].forEach(([a, b]) => { if (c[a] && c[b] && c[a] > c[b]) { [c[a], c[b]] = [c[b], c[a]]; writeCrit(c); } });
    return c;
  }

  /* Prototip: seçilen kriterlere uyan kayıt yoksa aynı kriterlere uyan örnek belgeler üretilir.
     Yalnız bu ekranda gösterilir, listelere kaydedilmez. */
  function ornekler(c, isyL, harL) {
    const K = D.load().filter((r) => r.durum !== 'İptal' && r.lines.length), n = c.noBas || c.noBit ? 1 : 3, gun = (t, g) => { const d = new Date(t + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + g); return d.toISOString().slice(0, 10); };
    const uy = (k, on) => (!c.cariBas || k >= c.cariBas) && (!c.cariBit || k <= c.cariBit) && (!c.oz2 || (CARI_INFO[k] || {}).oz2 === c.oz2) && k.startsWith(on), KM = Object.keys(OZ1_KM).find((k) => OZ1_KM[k] === c.oz1);
    return K.slice(0, n).map((r, i) => {
      const hareket = harL.length ? harL[i % harL.length] : r.hareket, alis = /^(FTA|IRS-2|SAS|ATK)/.test(hareket), T = Object.keys(D.CARI).sort(), U = [alis ? '320' : '120', ''].map((o) => T.filter((k) => uy(k, o))).find((l) => l.length), t0 = gun(c.tarihBit, -i), tarih = c.tarihBas && t0 < c.tarihBas ? c.tarihBas : t0;
      return { ...r, id: -(i + 1), hareket, tip: D.tipOf ? D.tipOf(hareket) : r.tip, isyeri: isyL[i % isyL.length], cari: U ? (U.includes(r.cari) ? r.cari : U[i % U.length]) : c.cariBas || c.cariBit || r.cari, tarih, vade: gun(tarih, 30), ...(r.teslim ? { teslim: gun(tarih, 10) } : {}), irs: '', no: c.noBas || c.noBit || r.no.slice(0, 3) + tarih.slice(0, 4) + String(900000001 + i), ...(KM ? { km: KM } : {}) };
    }).sort((x, y) => x.tarih.localeCompare(y.tarih));
  }

  function run(silent) {
    const c = validate();
    if (!c) return;
    const isyL = kodlar(c.isyeri), harL = kodlar(c.hareket), once = new Set(shown.map((r) => r.id)), kapali = new Set([...once].filter((id) => !secim.has(id)));
    shown = D.load().filter((r) => isyL.includes(r.isyeri) && (!c.tarihBas || r.tarih >= c.tarihBas) && r.tarih <= c.tarihBit
      && (!c.noBas || r.no >= c.noBas) && (!c.noBit || r.no <= c.noBit)
      && (!c.oz1 || oz1Of(r) === c.oz1) && (!c.oz2 || oz2Of(r) === c.oz2) && r.durum !== 'İptal'
      && (!c.cariBas || r.cari >= c.cariBas) && (!c.cariBit || r.cari <= c.cariBit) && (!harL.length || harL.includes(r.hareket)))
      .sort((a, b) => a.tarih.localeCompare(b.tarih) || a.no.localeCompare(b.no));
    const ornek = !shown.length; if (ornek) shown = ornekler(c, isyL, harL);
    // Yenilemede kaldırılmış işaretler korunur, yeni gelen belgeler işaretli eklenir
    secim.clear(); shown.forEach((r) => { if (!silent || !kapali.has(r.id)) secim.add(r.id); });
    lastRun = new Date();
    render();
    if (!silent && matchMedia('(max-width: 1100px)').matches) $('.mi-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (!silent) toast(ornek && shown.length ? `Bu kriterlere uygun ${shown.length} örnek ${CFG.noun} gösteriliyor` : shown.length ? `${shown.length} ${CFG.noun} görüntülendi` : `Kriterlere uyan ${CFG.noun} yok`);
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

  /* Belge tutarları: satır iskontosu, satırın kendi KDV oranı, KDV dahil fiyat, belge iskontosu ve tevkifat hesaba katılır.
     Formdan kaydedilen faturada matrah ve genel toplam kayıttan alınır; döküm faturayla aynı rakamı basar. */
  const oran = (l) => (l.vatCode ? parseInt(String(l.vatCode).replace(/\D/g, ''), 10) || 0 : l.kdv != null ? +l.kdv : KDV * 100);
  function hesap(r) {
    if (D.hesap) { const h = D.hesap(r); return { mal: h.brut, isk: r2(h.isk + h.alt), kdv: h.kdv, ek: 0, genel: h.genel, satir: r.lines.map((l, i) => ({ isk: r2(h.satir[i].brut - h.satir[i].net), kdv: h.satir[i].kdv, net: h.satir[i].net })) }; }
    const S = r.lines.map((l) => { const k = oran(l), b = ((l.mal || l.qty * l.price)) / (l.vatMode === 'Dahil' ? 1 + k / 100 : 1), n = r2(b * (1 - (l.disc || l.isk || 0) / 100)); return { b: r2(b), isk: r2(r2(b) - n), net: n, k }; });
    const mal = r2(S.reduce((t, x) => t + x.b, 0)), netT = r2(S.reduce((t, x) => t + x.net, 0)), mat = r.matrah != null ? r2(r.matrah) : netT, f = netT ? mat / netT : 1;
    S.forEach((x) => { x.kdv = r2((x.net * f * x.k) / 100); }); const kdv = r2(S.reduce((t, x) => t + x.kdv, 0)), genel = r.total != null && CFG.doc === 'fatura' ? r2(r.total) : r2(mat + kdv);
    return { mal, isk: r2(mal - mat), kdv, ek: r2(genel - mat - kdv), genel, satir: S };
  }
  const oranAd = (r) => { const o = [...new Set(r.lines.map(oran))]; return o.length === 1 ? ` (%${o[0]})` : ''; };
  const gunSay = (a, b) => (a && b ? Math.round((new Date(b) - new Date(a)) / 864e5) : 0), fv = (r, k) => (r.form && r.form[k]) || r[k] || '';
  const not = (r) => [fv(r, 'aciklama1'), fv(r, 'aciklama2'), fv(r, 'aciklama3'), r.acik].filter(Boolean).join(' ');

  // Satırlar sayfaya sığmazsa belge birden çok sayfaya bölünür; toplam son sayfadadır
  const SIGAR = { matbu: 16, a4: 18, fiyat: 18, a5: 7 };
  function page(r, mode) {
    const n = SIGAR[mode] || 18, P = []; for (let i = 0; i < Math.max(1, r.lines.length); i += n) P.push(r.lines.slice(i, i + n)); const h = hesap(r);
    return P.map((L, i) => sayfa(r, mode, { L, bas: i * n, son: i === P.length - 1, no: i + 1, top: P.length, h })).join('');
  }
  const kabuk = (r, mode, p, ic) => `<article class="mi-page mi-page--${mode === 'a5' ? 'a5' : 'a4'}${mode === 'matbu' ? ' mi-page--matbu' : ''}" data-id="${r.id}" aria-label="${esc(r.no)}${p.top > 1 ? `, sayfa ${p.no}` : ''}">${ic}${p.top > 1 && mode !== 'matbu' ? `<small class="mi-page__sf">Sayfa ${p.no} / ${p.top}</small>` : ''}</article>`;

  // Matbu kâğıt: her veri kâğıttaki yerine mm olarak yazılır. kagit() yalnız ekranda görünen örnek kâğıttır, basılmaz.
  const kagit = () => `<div class="mi-kagit" aria-hidden="true"><b style="left:12mm;top:10mm">FATURA</b><i style="left:12mm;top:30mm;width:108mm;height:32mm"></i><span style="left:14mm;top:31.5mm">Sayın</span><span style="left:14mm;top:55mm">V.D. / No</span><i style="left:126mm;top:12mm;width:72mm;height:32mm"></i>${['Tarih', 'Fatura No', 'Vade', 'İrsaliye No'].map((a, i) => `<span style="left:128mm;top:${14 + i * 7.6}mm">${a}</span>`).join('')}
    <i style="left:12mm;top:68mm;width:186mm;height:112mm"></i><i style="left:12mm;top:75mm;width:186mm;height:0"></i>${[[30, 'Miktar', 14], [112, 'Cinsi', 48], [142, 'Birim Fiyat', 119], [198, 'Tutar', 185]].map(([x, a, y], i) => `${i < 3 ? `<i style="left:${[33, 114, 144][i]}mm;top:68mm;width:0;height:112mm"></i>` : ''}<span style="left:${y}mm;top:69.5mm">${a}</span>`).join('')}<span style="left:147mm;top:69.5mm">KDV %</span>
    <i style="left:120mm;top:184mm;width:78mm;height:38mm"></i>${['Toplam', 'İskonto', 'KDV', 'Tevkifat / Diğer', 'Genel Toplam'].map((a, i) => `<span style="left:122mm;top:${186 + i * 7.2}mm">${a}</span>`).join('')}<i style="left:12mm;top:184mm;width:102mm;height:16mm"></i><span style="left:14mm;top:185.5mm">Yazıyla</span></div>`;
  function matbu(r, p) {
    const ci = CARI_INFO[r.cari] || {}, h = p.h, y = (x, t, v, sag, g) => `<span style="${sag ? 'right' : 'left'}:${sag ? 210 - x : x}mm;top:${t}mm${g ? `;width:${g}mm` : ''}"${g ? ` class="${g === 77 ? 'mi-tek' : 'mi-kir'}"` : ''}>${esc(v)}</span>`;
    const ust = [y(24, 34, D.CARI[r.cari] || r.cari, 0, 94), y(24, 40, ci.adres || '', 0, 94), y(34, 55, [ci.vd, ci.vkn].filter(Boolean).join(' / ')), y(196, 14, fmtDate(r.tarih), 1), y(196, 21.6, r.no, 1), y(196, 29.2, fmtDate(r.vade), 1), y(196, 36.8, r.irs || '', 1)];
    const orta = p.L.map((l, i) => { const t = 78 + i * 6.2; return y(31, t, tamam(l.qty), 1) + y(35, t, l.name, 0, 77) + y(142, t, fmt2.format(l.price), 1) + y(156, t, String(oran(l)), 1) + y(196, t, fmt2.format(h.satir[p.bas + i].net), 1); });
    const alt = p.son ? [h.mal, h.isk, h.kdv, h.ek, h.genel].map((v, i) => ((i === 1 || i === 3) && !v ? '' : y(196, 186 + i * 7.2, fmt2.format(v), 1))).join('') + y(14, 191, yaziyla(h.genel, r.para), 0, 98) + (not(r) ? y(14, 204, not(r), 0, 98) : '') : y(122, 186, `Devamı sonraki sayfada (${p.no} / ${p.top})`);
    return kabuk(r, 'matbu', p, `${kagit()}<div class="mi-veri">${ust.join('')}${orta.join('')}${alt}</div>`);
  }

  function sayfa(r, mode, p) {
    if (mode === 'matbu') return matbu(r, p);
    const ft = CFG.doc === 'fatura', fiyat = ft || mode === 'fiyat', a5 = mode === 'a5', ci = CARI_INFO[r.cari] || {}, h = p.h, doviz = r.para !== 'TRY', alis = ft && (r.tip || (D.tipOf ? D.tipOf(r.hareket) : '')) === 'Alış';
    const baslik = ft ? CFG.baslik || (D.iade && D.iade(r.hareket) ? 'İADE FATURASI' : alis ? 'SATINALMA FATURASI' : 'SATIŞ FATURASI') : r.hareket === 'IRS-201' ? 'ALIŞ İRSALİYESİ' : ['IRS-105', 'IRS-205'].includes(r.hareket) ? 'İADE İRSALİYESİ' : 'SEVK İRSALİYESİ';
    const B = ft ? [[CFG.noAd || 'Fatura No', r.no], [CFG.tarihAd || 'Fatura Tarihi', fmtDate(r.tarih)], ...(CFG.ek ? CFG.ek(r).map(([a, b]) => [a, b || '—']) : [['Vade Tarihi / Gün', r.vade ? `${fmtDate(r.vade)} / ${gunSay(r.tarih, r.vade)}` : '—'], ['İrsaliye No', r.irs || '—'], ...(fv(r, 'teslimSekli') ? [['Teslim Şekli', fv(r, 'teslimSekli')]] : []), ...(fv(r, 'odemeSekli') ? [['Ödeme Şekli', fv(r, 'odemeSekli')]] : [])]), ...(doviz ? [['Döviz / Kur', `${r.para} · ${new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 4 }).format(r.kur)}`]] : [])]
      : [['Seri / Sıra', `${r.no.slice(0, 3)} ${r.no.slice(3)}`], ['Düzenleme Tarihi', fmtDate(r.tarih)], ['Fiili Sevk', `${fmtDate(r.tarih)} ${r.saat || ''}`], ['Hareket', D.HAREKET[r.hareket] || r.hareket]];
    const K = ft ? [['Stok Kodu', 'kod', (l) => esc(l.code)], ['Mal / Hizmet', '', (l) => esc(l.name)], ['Miktar', 'num', (l) => fmt2.format(l.qty)], ['Birim', '', (l) => esc(l.unit)], ['Birim Fiyat', 'num', (l) => fmt2.format(l.price)], ...(h.satir.some((x) => x.isk) ? [['İskonto', 'num', (l, x) => fmt2.format(x.isk)]] : []), ['KDV', 'num', (l, x) => `%${oran(l)}${a5 ? '' : ` · ${fmt2.format(x.kdv)}`}`], ['Tutar', 'num', (l, x) => fmt2.format(x.net)]]
      : [['Sıra', 'num', (l, x, i) => i], ['Stok Kodu', 'kod', (l) => esc(l.code)], ['Mal / Hizmet', '', (l) => esc(l.name)], ['Miktar', 'num', (l) => fmt2.format(l.qty)], ['Birim', '', (l) => esc(l.unit)], ...(fiyat ? [['Birim Fiyat', 'num', (l) => fmt2.format(l.price)], ['Tutar', 'num', (l) => money((l.mal || l.qty * l.price), r.para)]] : [])];
    const T = !p.son || !fiyat ? '' : `<div class="mi-page__tot"><span>Mal / Hizmet Tutarı</span><b>${money(h.mal, r.para)}</b>${h.isk ? `<span>İskonto</span><b>−${money(h.isk, r.para)}</b>` : ''}<span>KDV${oranAd(r)}</span><b>${money(h.kdv, r.para)}</b>${h.ek ? `<span>${h.ek < 0 && r.lines.some((l) => l.tevkifat) ? 'KDV Tevkifatı' : 'Diğer / Yuvarlama'}</span><b>${h.ek < 0 ? '−' : ''}${money(Math.abs(h.ek), r.para)}</b>` : ''}<span>${ft ? 'Toplam Tutar' : 'Genel Toplam'}</span><b class="mi-genel">${money(h.genel, r.para)}</b>${doviz ? `<span>TL Karşılığı</span><b>${money(h.genel * r.kur)}</b>` : ''}</div>`;
    return kabuk(r, mode, p, `<header class="mi-page__head"><div><b>${esc(firmaAdi())}</b>${((i) => `<span>${esc([i.adres, i.il].filter(Boolean).join(' / '))}</span><span>${esc(i.vd)} · ${esc(i.kisi === 'G' ? i.tckn : i.vkn)}</span>`)(window.TANIM.isyeri(r.isyeri))}</div>
        <div class="mi-page__title"><b>${baslik}</b><dl>${B.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl></div></header>
      <section class="mi-page__cari"><span>Sayın</span><b>${esc(D.CARI[r.cari] || r.cari)}</b><span>${esc(ci.adres || '')}</span><span>${ci.vkn ? `${esc(ci.vd)} V.D. · ${esc(ci.vkn)} · ` : ''}Cari Kodu ${esc(r.cari)}</span></section>
      <table class="mi-page__lines"><thead><tr>${K.map(([a, c]) => `<th class="${c}">${a}</th>`).join('')}</tr></thead><tbody>${p.L.map((l, i) => `<tr>${K.map(([, c, f]) => `<td class="${c}">${f(l, h.satir[p.bas + i], p.bas + i + 1)}</td>`).join('')}</tr>`).join('')}</tbody>${ft || !p.son ? '' : `<tfoot><tr><td colspan="3">Toplam ${r.lines.length} kalem</td><td class="num">${fmt2.format(r.lines.reduce((s, l) => s + l.qty, 0))}</td><td></td>${fiyat ? '<td></td><td></td>' : ''}</tr></tfoot>`}</table>
      ${p.son ? `<div class="mi-page__alt"><p>${ft ? `<i>${esc(yaziyla(h.genel, r.para))}</i>` : ''}${not(r) ? `<span>${esc(not(r))}</span>` : ''}</p>${T}</div><footer class="mi-page__sign"><div><span>${ft ? 'Teslim Alan' : 'Teslim Eden'}</span><i></i></div><div><span>${ft ? 'Kaşe / İmza' : 'Teslim Alan'}</span><i></i></div></footer>` : '<p class="mi-devam">Devamı sonraki sayfada</p>'}`);
  }

  /* ---------- Dizaynlar ve kâğıt hizası ---------- */
  const dizaynlar = () => oku(DIZAYN_KEY, []).filter((d) => d.ekran === CFG.file), dzId = () => git('raporDosya').value;
  const mod = () => { const d = dizaynlar().find((x) => x.id === dzId()); return d ? d.taban : dzId(); }, dzAd = () => git('raporDosya').selectedOptions[0].text;
  function dizaynDoldur(v) { const o = dizaynlar(), el = git('raporDosya'); el.innerHTML = Object.entries(RAPOR).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('') + o.map((d) => `<option value="${esc(d.id)}">${esc(d.ad)}</option>`).join(''); el.value = v && [...el.options].some((x) => x.value === v) ? v : Object.keys(RAPOR)[0]; }
  const hiza = () => oku(HIZA_KEY, {})[`${CFG.file}:${dzId()}`] || { x: 0, y: 0 };
  function hizaYaz(x, y) { const h = oku(HIZA_KEY, {}); h[`${CFG.file}:${dzId()}`] = { x, y }; yaz(HIZA_KEY, h); hizaUygula(); }
  const sinir = (v) => Math.max(-30, Math.min(30, Math.round((parseFloat(String(v).replace(',', '.')) || 0) * 2) / 2));
  function hizaUygula() { const h = hiza(), p = git('miPages'); p.style.setProperty('--hx', `${h.x}mm`); p.style.setProperty('--hy', `${h.y}mm`); git('hzX').value = String(h.x).replace('.', ','); git('hzY').value = String(h.y).replace('.', ','); git('hizaBtn').classList.toggle('is-ayarli', !!(h.x || h.y)); }

  /* ---------- Önizleme alanı ---------- */
  let olcek = 0; // 0: genişliğe sığdır
  const PX = { a4: 794, a5: 560 };
  function olcekle() { const p = git('miPages'), sig = Math.min(1, Math.max(0.3, (p.clientWidth - (p.clientWidth < 600 ? 24 : 56)) / (mod() === 'a5' ? PX.a5 : PX.a4))), z = olcek || sig; p.style.setProperty('--z', z.toFixed(3)); git('zYuz').textContent = `%${Math.round(z * 100)}`; git('zSig').classList.toggle('is-active', !olcek); return z; }
  function secimYaz() {
    const n = secili().length, T = shown.length; $('#miCount').textContent = `${T} ${CFG.noun}`; const h = git('miHepsi'); h.checked = !!T && n === T; h.indeterminate = n > 0 && n < T; git('miSec').textContent = n === T ? 'Hepsi yazdırılacak' : n ? `${n} / ${T} yazdırılacak` : 'Hiçbiri seçili değil';
    git('secAd').textContent = n === T ? 'Belge seç' : `${n} / ${T} seçili`; git('btnSec').classList.toggle('is-ayarli', n !== T);
    git('btnYazdir').disabled = !n; git('yazAd').textContent = n ? `Yazdır (${n})` : 'Yazdır'; $$('.mi-page').forEach((p) => p.classList.toggle('is-off', !secim.has(+p.dataset.id)));
  }
  function render() {
    const m = mod(), pg = git('miPages'), matb = m === 'matbu';
    $('#miStamp').textContent = lastRun ? `Saat ${lastRun.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })} itibarıyla` : '';
    $('.mi-body').classList.toggle('is-bos', !shown.length); $$('[data-matbu]').forEach((x) => { x.hidden = !matb; });
    $('#miIndex').innerHTML = shown.map((r, i) => `<div class="mi-oge${i ? '' : ' is-active'}" data-oge="${r.id}"><input type="checkbox" class="check" data-sec="${r.id}"${secim.has(r.id) ? ' checked' : ''} aria-label="${esc(r.no)} yazdırılsın"><button type="button" data-go="${r.id}"><b>${esc(r.no)}</b><span>${esc(D.CARI[r.cari] || r.cari)}</span><small>${fmtDate(r.tarih)}<em>${CFG.doc === 'fatura' ? money(hesap(r).genel, r.para) : `${r.lines.length} kalem`}</em></small></button></div>`).join('');
    pg.innerHTML = shown.length ? shown.map((r) => page(r, m)).join('') : !lastRun ? `<div class="empty-state"><strong>Döküm burada görünür</strong><p>Kriterleri seçip Görüntüle’ye basın.</p></div>` : `<div class="empty-state"><strong>Kriterlere uyan ${CFG.noun} yok</strong>${$('#tarihBas').value ? '<p>Seçtiğiniz tarih aralığında kayıt yok.</p><button class="btn" type="button" data-tumtarih>Tüm tarihleri göster</button>' : '<p>Kriterleri değiştirip yeniden deneyin.</p>'}</div>`;
    pg.scrollTop = 0; ara(); secimYaz(); hizaUygula(); olcekle(); sira = 0; sayfaYaz();
  }
  let sira = 0; const syf = () => $$('#miPages .mi-page');
  function sayfaYaz() {
    const P = syf(); git('pgNo').textContent = P.length ? `${sira + 1} / ${P.length}` : '0 / 0'; git('pgOnce').disabled = sira <= 0; git('pgSonra').disabled = sira >= P.length - 1;
    const id = P[sira] && P[sira].dataset.id; $$('.mi-oge').forEach((o) => { const on = o.dataset.oge === id; if (on && !o.classList.contains('is-active')) { const L = git('miIndex'), a = o.offsetTop - L.offsetTop; if (a < L.scrollTop || a + o.offsetHeight > L.scrollTop + L.clientHeight) L.scrollTop = a - 40; } o.classList.toggle('is-active', on); });
  }
  const konum = (el) => { const p = git('miPages'); return el.getBoundingClientRect().top - p.getBoundingClientRect().top + p.scrollTop; };
  let gidiyor = 0; function sayfaGit(i, ani) { const P = syf(); if (!P[i]) return; sira = i; gidiyor = Date.now() + (ani ? 80 : 700); git('miPages').scrollTo({ top: konum(P[i]) - 16, behavior: ani ? 'auto' : 'smooth' }); sayfaYaz(); }
  git('miPages').addEventListener('scroll', () => { if (Date.now() < gidiyor) return; const p = git('miPages'), orta = p.scrollTop + p.clientHeight / 3, P = syf(); let k = 0; P.forEach((x, i) => { if (konum(x) <= orta) k = i; }); if (k !== sira) { sira = k; sayfaYaz(); } }, { passive: true });
  git('miPages').addEventListener('click', (e) => { if (e.target.closest('[data-tumtarih]')) { $('#tarihBas').value = ''; $('#tarihBit').value = today(); run(false); } });
  git('pgOnce').addEventListener('click', () => sayfaGit(sira - 1)); git('pgSonra').addEventListener('click', () => sayfaGit(sira + 1));
  const adim = (y) => { const z = olcekle(), L = [0.5, 0.67, 0.8, 1, 1.25, 1.5], n = y > 0 ? L.find((x) => x > z + 0.01) : [...L].reverse().find((x) => x < z - 0.01), k = sira; if (n) { olcek = n; olcekle(); sayfaGit(k, true); } };
  git('zEks').addEventListener('click', () => adim(-1)); git('zArt').addEventListener('click', () => adim(1)); git('zSig').addEventListener('click', () => { olcek = 0; olcekle(); sayfaGit(sira, true); });
  if (window.ResizeObserver) new ResizeObserver(() => { if (!olcek) olcekle(); }).observe(git('miPages'));
  $('#miIndex').addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) sayfaGit(syf().findIndex((p) => p.dataset.id === b.dataset.go)); });
  $('#miIndex').addEventListener('change', (e) => { const id = +e.target.dataset.sec; if (e.target.checked) secim.add(id); else secim.delete(id); secimYaz(); });
  git('miHepsi').addEventListener('change', (e) => { secim.clear(); if (e.target.checked) shown.forEach((r) => secim.add(r.id)); $$('[data-sec]').forEach((x) => { x.checked = e.target.checked; }); secimYaz(); });
  git('btnSec').addEventListener('click', () => { const on = $('.mi-body').classList.toggle('is-liste'); git('btnSec').setAttribute('aria-expanded', String(on)); });
  function ara() { const q = norm(git('miAra').value.trim()); let n = 0; $$('.mi-oge').forEach((o) => { o.hidden = !!q && !norm(o.textContent).includes(q); if (!o.hidden) n += 1; }); git('miYok').hidden = !q || !!n; }
  git('miAra').addEventListener('input', ara);
  git('kagitGoster').addEventListener('change', (e) => git('miPages').classList.toggle('is-kagitsiz', !e.target.checked));
  ['hzX', 'hzY'].forEach((k) => git(k).addEventListener('change', () => hizaYaz(sinir(git('hzX').value), sinir(git('hzY').value))));
  $$('[data-hz]').forEach((b) => b.addEventListener('click', () => { const h = hiza(), [k, d] = b.dataset.hz.split(':'); h[k] = sinir(h[k] + +d); hizaYaz(h.x, h.y); }));
  git('hzSifir').addEventListener('click', () => hizaYaz(0, 0));
  $('#raporDosya').addEventListener('change', () => { if (lastRun) render(); });
  $('#btnGoruntule2').addEventListener('click', () => run(false));
  $('.page').addEventListener('keydown', (e) => { if (e.key === 'Enter' && menu.hidden && e.target.matches('.form-flow .input')) { e.preventDefault(); run(false); } });
  $('#btnTemizle').addEventListener('click', () => { writeCrit({ firma: 'ZDTEST', isyeri: 'ZDTEST', tarihBas: '', tarihBit: today() }); $('#sablon').value = ''; lastRun = null; shown = []; secim.clear(); render(); toast('Kriterler varsayılana döndü'); });
  $$('[data-aralik]').forEach((b) => b.addEventListener('click', () => { $('#tarihBas').value = { gun: today(), ay: monthStart(), yil: today().slice(0, 4) + '-01-01', hepsi: '' }[b.dataset.aralik]; $('#tarihBit').value = today(); if (lastRun) run(true); }));

  /* ---------- Yazdır: işaretli belgeler gerçek kâğıt ölçüsünde ---------- */
  function basHazirla() {
    basTemizle(); const L = secili(); if (!L.length) return; const d = document.createElement('div'), h = hiza(); d.className = 'ek-yazdir mi-bas'; if (mod() === 'matbu') { d.style.setProperty('--hx', `${h.x}mm`); d.style.setProperty('--hy', `${h.y}mm`); }
    d.innerHTML = `<style>@page { size: ${mod() === 'a5' ? 'A5' : 'A4'}; margin: 0; }</style>${L.map((r) => page(r, mod())).join('')}`; document.body.append(d);
  }
  const basTemizle = () => $$('.mi-bas').forEach((x) => x.remove());
  window.addEventListener('beforeprint', basHazirla); window.addEventListener('afterprint', basTemizle);
  git('btnYazdir').addEventListener('click', () => window.print());

  /* ---------- Otomatik yenile ---------- */
  let timer = null;
  $('#otoYenile').addEventListener('change', (e) => {
    clearInterval(timer);
    if (e.target.checked) { timer = setInterval(() => { if (lastRun) run(true); }, 60000); toast('Rapor her dakika yenilenecek'); }
    else toast('Otomatik yenileme kapatıldı');
  });

  /* ---------- Filtre şablonları ---------- */
  const loadSablon = () => { try { return JSON.parse(localStorage.getItem(SABLON_KEY) || '[]'); } catch (e) { return []; } };
  const saveSablon = (l) => { try { localStorage.setItem(SABLON_KEY, JSON.stringify(l)); } catch (e) { /* yoksay */ } };
  function fillSablon(sel = '') {
    $('#sablon').innerHTML = '<option value="">Şablon seçilmedi</option>' + loadSablon().map((s) => `<option value="${esc(s.name)}"${s.name === sel ? ' selected' : ''}>${esc(s.name)}</option>`).join('');
  }
  const closeMenus = () => $$('.dropdown.is-open').forEach((d) => d.classList.remove('is-open'));
  const adSor = (baslik, metin, etiket, deger) => window.KARTMODU.onay({ baslik, metin, evet: 'Kaydet', form: `<label class="form__label" for="mAd">${etiket}</label><input class="input" id="mAd" name="ad" maxlength="60" autocomplete="off" value="${esc(deger || '')}">`, kontrol: (v) => (v.ad.trim() ? '' : `${etiket} yazın`) });
  $('#btnSablonKaydet').addEventListener('click', async () => {
    closeMenus(); const c = validate(); if (!c) return;
    const v = await adSor('Filtre şablonu kaydet', 'Kriterler ve seçili dizayn bu adla saklanır.', 'Şablon adı', $('#sablon').value); if (!v) return; const name = v.ad.trim();
    saveSablon([...loadSablon().filter((s) => s.name !== name), { name, crit: c, rapor: dzId() }]); fillSablon(name); toast(`Şablon kaydedildi: ${name}`, 'success');
  });
  $('#btnDizayn').addEventListener('click', async () => {
    closeMenus(); const v = await adSor('Dizayn ekle', `“${dzAd()}” kopyalanır. Farklı yazıcı ya da kâğıt için hizasını ayrı ayarlayabilirsiniz.`, 'Dizayn adı'); if (!v) return; const ad = v.ad.trim();
    if ([...git('raporDosya').options].some((o) => norm(o.text) === norm(ad))) return toast('Bu adda bir dizayn var', 'error');
    const id = 'dz' + Date.now(), h = hiza(); yaz(DIZAYN_KEY, [...oku(DIZAYN_KEY, []), { id, ad, taban: mod(), ekran: CFG.file }]); dizaynDoldur(id); hizaYaz(h.x, h.y); render(); toast(`Dizayn eklendi: ${ad}`, 'success');
  });
  $('#btnDizaynSil').addEventListener('click', async () => {
    closeMenus(); const d = dizaynlar().find((x) => x.id === dzId()); if (!d) return toast('Hazır dizaynlar silinemez; eklediğiniz bir dizaynı seçin', 'error');
    if (!(await window.KARTMODU.onay({ baslik: `${d.ad} silinsin mi?`, metin: 'Bu dizayn ve hiza ayarı silinir.', evet: 'Sil', tehlike: true }))) return; yaz(DIZAYN_KEY, oku(DIZAYN_KEY, []).filter((x) => x.id !== d.id)); dizaynDoldur(d.taban); render(); toast(`Dizayn silindi: ${d.ad}`);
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
    writeCrit(s.crit); dizaynDoldur(s.rapor);
    if (lastRun) run(true);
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
    if (!lastRun) run(true); if (!lastRun) return; if (!secili().length) return toast(shown.length ? `En az bir ${CFG.noun} işaretleyin` : `Kriterlere uyan ${CFG.noun} yok`, 'error');
    const k = b.dataset.export, stamp = new Date().toISOString().slice(0, 10);
    if (k === 'pdf') { toast('Açılan pencerede hedef olarak "PDF olarak kaydet"i seçin'); return setTimeout(() => window.print(), 300); }
    if (k === 'excel') {
      const head = ['Belge No', 'Tarih', 'Hareket', 'Cari Kodu', 'Cari Adı', 'Sıra', 'Stok Kodu', 'Stok Adı', 'Miktar', 'Birim', 'Birim Fiyat', ...(CFG.doc === 'fatura' ? ['İskonto', 'KDV %', 'KDV Tutarı', 'Tutar', 'Belge Toplamı'] : []), 'Döviz'];
      const rows = secili().flatMap((r) => { const h = hesap(r); return r.lines.map((l, i) => [r.no, fmtDate(r.tarih), r.hareket, r.cari, D.CARI[r.cari] || '', i + 1, l.code, l.name, fmt2.format(l.qty), l.unit, fmt2.format(l.price), ...(CFG.doc === 'fatura' ? [fmt2.format(h.satir[i].isk), oran(l), fmt2.format(h.satir[i].kdv), fmt2.format(h.satir[i].net), fmt2.format(h.genel)] : []), r.para]); });
      const csv = [head, ...rows].map((x) => x.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\r\n');
      download(`${CFG.file}-${stamp}.csv`, '\ufeff' + csv, 'text/csv;charset=utf-8');
    } else {
      const dis = k === 'xmlDis';
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<${CFG.xmlRoot} rapor="${xmlEsc(dzAd())}">\n` + secili().map((r) => `  <${CFG.xmlItem} no="${xmlEsc(r.no)}" tarih="${r.tarih}" hareket="${xmlEsc(r.hareket)}" doviz="${r.para}"${CFG.doc === 'fatura' ? ` kdv="${hesap(r).kdv}" genelToplam="${hesap(r).genel}"` : ''}>\n    <Cari kod="${xmlEsc(r.cari)}">${xmlEsc(D.CARI[r.cari] || '')}</Cari>\n`
        + r.lines.map((l, i) => `    <Kalem sira="${i + 1}" stokKodu="${xmlEsc(l.code)}" miktar="${l.qty}" birim="${xmlEsc(l.unit)}" birimFiyat="${l.price}">${xmlEsc(l.name)}</Kalem>`).join('\n') + `\n  </${CFG.xmlItem}>`).join('\n') + `\n</${CFG.xmlRoot}>\n`;
      download(`${dis ? 'dis-kaynak-' : ''}${CFG.file}-${stamp}.xml`, xml, 'application/xml');
    }
    toast(k === 'xmlDis' ? `Dış kaynak XML'i oluşturuldu · ${secili().length} ${CFG.noun}` : `${secili().length} ${CFG.noun} ${k === 'excel' ? 'Excel' : 'XML'} olarak indirildi`, 'success');
  }));

  /* ---------- Mail ve WhatsApp gönderme ----------
     Prototipte gönderim yapılmaz; doğrulama sonrası gönderildi bildirimi gösterilir. */
  const splitMails = (v) => String(v || '').split(/[;,\s]+/).map((x) => x.trim()).filter(Boolean);
  const MAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const me = () => ($('.user__name')?.textContent || 'Kullanıcı').trim();
  const backdropS = $('#miBackdrop');
  let openSend = null;
  const rangeText = () => ($('#tarihBas').value ? `${fmtDate($('#tarihBas').value)} – ${fmtDate($('#tarihBit').value)}` : `${fmtDate($('#tarihBit').value)} tarihine kadar`);
  const stampFile = () => new Date().toISOString().slice(0, 10);
  function openDrawer(el) {
    closeMenus();
    if (!lastRun) run(true); if (!lastRun) return; if (!secili().length) return toast(shown.length ? `En az bir ${CFG.noun} işaretleyin` : `Kriterlere uyan ${CFG.noun} yok`, 'error');
    openSend = el; el.hidden = false; backdropS.hidden = false;
    requestAnimationFrame(() => { el.classList.add('is-open'); backdropS.classList.add('is-open'); });
  }
  function closeDrawer() {
    const el = openSend; if (!el) return;
    openSend = null; el.classList.remove('is-open'); backdropS.classList.remove('is-open');
    setTimeout(() => { el.hidden = true; backdropS.hidden = true; }, 200);
  }
  const cariMails = () => [...new Set(secili().map((r) => r.cari))].filter((c) => ILETISIM[c]).map((c) => ILETISIM[c][0]);
  function openMail() {
    openDrawer($('#mailDrawer'));
    if (!openSend) return;
    const rapor = dzAd();
    $('#mailSub').textContent = `${secili().length} ${CFG.noun} · ${rapor}`;
    ['#mKime', '#mCc', '#mBcc'].forEach((s) => { $(s).value = ''; $(s).classList.remove('is-invalid'); });
    $('#mCariSec').checked = false;
    $('#mKonu').value = `${rapor} · ${rangeText()}`; $('#mKonu').classList.remove('is-invalid');
    $('#mAciklama').value = `Merhaba,\n\nEkte ${rangeText()} tarihli ${secili().length} ${CFG.nounGen} matbu dökümü yer almaktadır.\n\nİyi çalışmalar,\n${me()}`;
    const f = stampFile();
    $('#mEkler').innerHTML = [[`${CFG.file}-${f}.pdf`, `${secili().length} sayfa`, true], [`${CFG.file}-${f}.csv`, 'Excel', false], [`${CFG.file}-${f}.xml`, 'XML', false]]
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
    $('#waSub').textContent = `${secili().length} ${CFG.noun} · ${dzAd()} (PDF bağlantısı)`;
    $('#waTel').value = ''; $('#waTel').classList.remove('is-invalid');
    const token = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);
    $('#waMesaj').value = `${me()} → ${dzAd()} PDF (${rangeText()}, ${secili().length} ${CFG.noun}):\nhttps://rapor.girus.example/indir/${token}`;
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
  fillSablon(); dizaynDoldur();
  writeCrit({ firma: 'ZDTEST', isyeri: 'ZDTEST', tarihBas: '', tarihBit: today() });
  render();
  const krit = (on) => { $('.mi-duzen').classList.toggle('is-genis', !on); git('btnKrit').setAttribute('aria-expanded', String(on)); git('kritAd').textContent = on ? 'Kriterleri gizle' : 'Kriterleri göster'; };
  git('btnKrit').addEventListener('click', () => krit($('.mi-duzen').classList.contains('is-genis'))); krit(true);
})();
