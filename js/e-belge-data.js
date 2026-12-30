/* =========================================================
   girus · e-Belge ortak verisi
   Cari mükellef bilgileri, gönderilen belgelerin e-durumları, gelen kutuları,
   yanıtlar ve loglar. Fatura/irsaliye/makbuz kayıtları kendi veri dosyalarındadır.
   Bütün kişi, firma ve vergi numaraları örnektir. Gerçek GİB bağlantısı yoktur.
   ========================================================= */
(() => {
  const { read, write, round2, today, nowTime, iso } = window.ORTAK;
  const I = window.IRSALIYE, F = window.FATURA;
  const K = { meta: 'girus.eBelge.v1', cari: 'girus.eCari.v1', fatura: 'girus.alinanFatura.v1', irsaliye: 'girus.alinanIrsaliye.v1', yanit: 'girus.gelenYanit.v1', log: 'girus.eLog.v1' };
  const gun = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
  const simdi = () => `${today()} ${nowTime()}`;

  /* ---------- Kullanıcı ve cariler ---------- */
  const KULLANICI = [
    { v: 'ZDTEST-01', n: 'ZD Test e-Belge kullanıcısı', firma: 'ZDTEST · ZD TEST FİRMASI', isyeri: 'ZDTEST', isyeriAd: 'ZD TEST FİRMASI', ad: 'zdtest@ebelge', acik: 'Merkez işyeri e-belge hesabı' },
    { v: 'UYUM01-01', n: 'Uyumsoft Merkez e-Belge kullanıcısı', firma: 'UYUM01 · UYUMSOFT MERKEZ', isyeri: 'UYUM01', isyeriAd: 'UYUMSOFT MERKEZ', ad: 'uyum01@ebelge', acik: 'Uyumsoft merkez hesabı' },
  ];
  const ISYERI = [{ v: 'ZDTEST', n: 'ZD TEST FİRMASI' }, { v: 'UYUM01', n: 'UYUMSOFT MERKEZ' }];
  // İşyeri tanımı (isyeri.html) bütün seçim listelerini besler
  if (window.TANIM && window.TANIM.isyerleri) ISYERI.splice(0, ISYERI.length, ...window.TANIM.isyerleri());
  const c = (vkn, il, mail, ef, ei, tem, tarih) => ({ vkn, il, mail, ef, ei, tem, tarih, ulke: il === '-' ? 'Yurt dışı' : 'Türkiye', son: '2026-12-01 09:00' });
  const CK = {
    '120 1 001': c('1111111101', 'İstanbul', 'fatura@elmas.example', true, false, 'CURGEN', '2021-03-11'), '120 1 002': c('1111111102', 'Ankara', 'muhasebe@lale.example', false, false, 'CURGEN', ''),
    '120 1 003': c('1111111103', 'İzmir', 'fatura@mavitaki.example', true, true, 'EDEMIR', '2022-07-02'), '120 1 004': c('1111111104', 'Bursa', 'fatura@yildiz.example', true, true, 'AYILMAZ', '2020-11-24'),
    '120 1 005': c('1111111105', 'Antalya', 'info@defne.example', false, false, 'MKAYA', ''), '120 1 006': c('1111111106', 'İstanbul', 'fatura@atlasmoda.example', true, true, 'AYILMAZ', '2023-02-10'),
    '120 1 010': c('1111111110', 'Konya', 'muhasebe@pembe.example', false, false, 'CURGEN', ''), '120 2 001': c('', '-', 'invoice@bella.example', false, false, 'EDEMIR', ''), '120 3 001': c('', '-', 'ap@coral.example', false, false, 'EDEMIR', ''),
    '320 1 001': c('1111113201', 'İstanbul', 'satis@tedarikci1.example', true, true, 'MKAYA', '2021-06-25'), '320 1 002': c('1111113202', 'Kocaeli', 'satis@celiktaki.example', true, true, 'MKAYA', '2019-07-22'),
  };
  if (window.TANIM) window.TANIM.load('cari').forEach((r) => { if (!CK[r.kod]) CK[r.kod] = { ...c(r.vkn, r.il || (r.ulke && r.ulke !== 'Türkiye' ? '-' : ''), r.mail || '', false, false, r.temsilci, ''), ulke: r.ulke || 'Türkiye' }; });
  Object.entries(read(K.cari, {})).forEach(([k, v]) => { if (CK[k]) Object.assign(CK[k], v); });
  function cariYaz(kod, deg) { const s = read(K.cari, {}); s[kod] = { ...s[kod], ...deg }; Object.assign(CK[kod], deg); write(K.cari, s); }
  const pasif = () => new Set(window.TANIM ? window.TANIM.load('cari').filter((r) => r.aktif === false).map((r) => r.kod) : []);
  const cariAd = (k) => I.CARI[k] || k;
  const cariler = (on) => Object.entries(I.CARI).filter(([k]) => !on || (k.startsWith(on) && !pasif().has(k))).filter(((g) => ([k]) => !g || g({ cari: k }))(window.TANIM && window.TANIM.veriGor ? window.TANIM.veriGor('Cari') : null)).map(([v, n]) => ({ v, n }));
  const mukellef = (k) => !!(CK[k] && CK[k].ef);
  const TEMSILCI = [{ v: 'CURGEN', n: 'Çiğdem Ürgen' }, { v: 'AYILMAZ', n: 'Ahmet Yılmaz' }, { v: 'EDEMIR', n: 'Elif Demir' }, { v: 'MKAYA', n: 'Mert Kaya' }];
  const temsilci = (r) => r.temsilci || (CK[r.cari] || {}).tem || '';

  /* ---------- GİB mükellef listesi (örnek) ---------- */
  const AD = ['Akçam', 'Beyazdağ', 'Cevizli', 'Defneler', 'Ege Rüzgarı', 'Fulya', 'Gökova', 'Hilalkent', 'Irmak', 'Kavaklı', 'Lodos', 'Meltemli', 'Narlıdere', 'Ovacık', 'Poyrazlı'];
  const SEK = [['Gıda San. Tic. Ltd. Şti.', 7], ['Tekstil A.Ş.', 5], ['Lojistik Ltd. Şti.', 3], ['Yapı Malzemeleri A.Ş.', 2]];
  const GIB = [];
  SEK.forEach(([s], j) => AD.forEach((a, i) => { const n = j * AD.length + i + 1; GIB.push({ id: n, vkn: '99900' + String(n).padStart(5, '0'), ad: `Örnek ${a} ${s}`, kutu: n % 3 ? `urn:mail:defaultpk@ornek${n}.example` : '', tarih: `${2019 + (n % 7)}-${String((n * 5) % 12 + 1).padStart(2, '0')}-${String((n * 7) % 28 + 1).padStart(2, '0')} ${String(8 + (n % 10)).padStart(2, '0')}:${String((n * 13) % 60).padStart(2, '0')}` }); }));
  Object.entries(CK).filter(([, x]) => x.vkn).forEach(([k, x], i) => { if (x.ef || k === '120 1 010') GIB.push({ id: 100 + i, vkn: x.vkn, ad: cariAd(k), kutu: `urn:mail:defaultpk@${x.mail.split('@')[1]}`, tarih: `${x.tarih || '2026-12-15'} 10:30`, ei: x.ei || k === '120 1 010' }); });

  /* ---------- Giden belge durumları ---------- */
  const META = { 'fatura:52041': { durum: 'Hatalı', hata: 'Alıcı posta kutusu bulunamadı (1163)' }, 'irsaliye:36022': { durum: 'Hatalı', hata: 'Araç plakası ya da nakliyeci bilgisi yok (1217)' }, 'irsaliye:36020': { plaka: '' } };
  const metaHepsi = () => read(K.meta, {});
  const meta = (tur, id) => ({ ...META[`${tur}:${id}`], ...metaHepsi()[`${tur}:${id}`] });
  function metaYaz(tur, id, deg) { const m = metaHepsi(), k = `${tur}:${id}`; m[k] = { ...m[k], ...deg }; write(K.meta, m); }
  // ETTN: kayıt kimliği ve yenileme sayısından türeyen sabit örnek değer
  function ettn(tur, id) {
    let x = [...`${tur}:${id}:${meta(tur, id).yeni || 0}`].reduce((s, ch) => Math.imul(s ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261) || 1;
    let o = ''; while (o.length < 32) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; o += x.toString(16).padStart(8, '0'); }
    return `${o.slice(0, 8)}-${o.slice(8, 12)}-4${o.slice(13, 16)}-a${o.slice(17, 20)}-${o.slice(20, 32)}`.toUpperCase();
  }
  const DEPO = { fatura: F, irsaliye: I, mustahsil: window.MUSTAHSIL, smm: window.SMM };
  // Belgeyi karşı taraf düzenliyorsa Alış: satış iadesinde faturayı müşteri, alış iadesinde biz keseriz
  const yon = (h) => (!/^FTA-204/.test(h) && /^(FTA|IRS-201|FTS-105)/.test(h) ? 'Alış' : 'Satış');
  // Hazır → Gönderildi (irsaliyede Onay Bekliyor) → Onaylandı; Hatalı belge yenilenip Hazır'a döner
  function durum(tur, r) {
    const m = meta(tur, r.id);
    if (r.durum === 'İptal') return 'İptal';
    if (tur === 'irsaliye') return m.durum || (r.durum === 'Faturalandı' || r.id < 36012 ? 'Onaylandı' : r.id < 36020 ? 'Onay Bekliyor' : 'Hazır');
    if (r.durum === 'Gönderildi' || r.durum === 'Onaylandı') return r.durum;
    return m.durum || 'Hazır';
  }
  // Kayıt neden düzeltilemez? Boşsa düzeltilebilir. Alışta yalnız iptal ve faturalanma kilitler;
  // satışta GİB'e giden belge kilitlenir, Hazır ve Hatalı belge düzeltilebilir.
  function kilit(tur, r) {
    if (r.durum === 'İptal') return 'İptal edilmiş kayıt değiştirilemez';
    if (tur === 'irsaliye' && r.durum === 'Faturalandı') return 'Faturalanmış irsaliye değiştirilemez';
    const P = window.TANIM && window.TANIM.param;
    if (P && tur === 'irsaliye' && r.siparis && !P('irs.duzelt')) return 'Siparişten gelen irsaliye değiştirilemez (modül parametresi)';
    if (P && tur === 'fatura' && r.irs && !P('fat.duzelt')) return 'İrsaliyeden gelen fatura değiştirilemez (modül parametresi)';
    if ((tur === 'fatura' || tur === 'irsaliye') && yon(r.hareket) === 'Alış') return '';
    return ['Hazır', 'Hatalı'].includes(durum(tur, r)) ? '' : 'GİB’e gönderildiği için değiştirilemez';
  }
  // İşyeri kartındaki e-Belge geçiş tarihi: geçişten önceki belge gönderilemez
  function gecisEngel(r) {
    const T = window.TANIM; if (!T || !T.isyeri || !r.isyeri) return ''; const [k, ad] = r.tur === 'irsaliye' ? ['ei', 'e-İrsaliye'] : r.tur === 'fatura' ? (mukellef(r.cari) ? ['ef', 'e-Fatura'] : ['ea', 'e-Arşiv']) : ['em', 'e-Müstahsil / e-SMM'], g = T.isyeri(r.isyeri)[k];
    return !g ? `${r.isyeri} işyerinde ${ad} geçiş tarihi girilmemiş` : r.tarih < g ? `${r.no}: ${ad} geçişinden (${window.ORTAK.fmtDate(g)}) önceki belge gönderilemez` : '';
  }
  function belgeler(tur) {
    return DEPO[tur].load().filter((r) => tur === 'mustahsil' || tur === 'smm' || yon(r.hareket) === 'Satış').map((r) => {
      const m = meta(tur, r.id), k = CK[r.cari] || {};
      return { ...r, _k: tur, tur, eDurum: durum(tur, r), hata: m.hata || '', ettn: ettn(tur, r.id), gonderim: m.gonderim || '', ek: m.ek || '', yazdir: m.yazdir || '', vkn: k.vkn || '', mail: k.mail || '', il: k.il || '',
        cariAd: tur === 'mustahsil' ? window.MUSTAHSIL.URETICI[r.cari] : cariAd(r.cari), hareketAd: DEPO[tur].HAREKET[r.hareket] || r.hareket,
        sekil: tur === 'fatura' ? (mukellef(r.cari) ? 'e-Fatura' : 'e-Arşiv') : '', senaryo: tur === 'fatura' ? (mukellef(r.cari) ? (r.para === 'TRY' ? 'Ticari Fatura' : 'İhracat') : 'e-Arşiv Fatura') : '',
        toplam: tur === 'fatura' ? Math.abs(round2(F.total(r))) : tur === 'irsaliye' ? round2(I.total(r)) : tur === 'smm' ? window.SMM.calc(r).tahsil : window.MUSTAHSIL.calc(r).odenecek,
        plaka: m.plaka !== undefined ? m.plaka : r.id > 36024 && tur === 'irsaliye' ? '' : '34 ZDT 101', sofor: m.sofor ?? 'Örnek', soforSoyad: m.soforSoyad ?? 'Sürücü', soforTc: m.soforTc ?? '11111111190', soforTel: m.soforTel ?? '0500 000 00 01', dorse: m.dorse || '', nakliyeci: m.nakliyeci || '', sevkIl: m.sevkIl ?? (k.il === '-' ? '' : k.il || ''), sevkIlce: m.sevkIlce || 'Merkez', sevkTarih: m.sevkTarih || r.tarih, sevkSaat: m.sevkSaat || r.saat || '' };
    });
  }
  // Kaynak kayıttaki durum da ilerler: fatura ve makbuz listeleri aynı bilgiyi gösterir
  function durumYaz(tur, id, d, ek = {}) {
    metaYaz(tur, id, { durum: d, hata: '', ...ek });
    if (tur === 'irsaliye') return;
    const D = DEPO[tur], l = D.load(), r = l.find((x) => x.id === id);
    if (r) { if (d === 'Gönderildi' || d === 'Onaylandı') { r.durum = d; if (tur === 'smm') r.gib = r.no; } D.save(l); }
  }
  // Hatalı belgeye yeni durum ve yeni ETTN verir; belge yeniden gönderilebilir
  const yenile = (tur, id) => { const m = meta(tur, id); metaYaz(tur, id, { durum: 'Hazır', hata: '', yeni: (m.yeni || 0) + 1 }); };

  /* ---------- Loglar ---------- */
  const LOG = [
    { id: 903, tarih: '2026-12-27 16:42', mesaj: 'Alıcı posta kutusu bulunamadı', kod: '1163', sql: '', tip: 'e-Fatura', belge: 'FTS2026000000118' },
    { id: 902, tarih: '2026-12-25 15:50', mesaj: 'Araç plakası ya da nakliyeci bilgisi yok', kod: '1217', sql: '', tip: 'e-İrsaliye', belge: 'ZDI2026000000046' },
    { id: 901, tarih: '2026-12-19 09:12', mesaj: 'Servise ulaşılamadı, belge yeniden denendi', kod: 'TIMEOUT', sql: 'SELECT id FROM e_kuyruk WHERE durum = 0', tip: 'e-Arşiv', belge: '' },
  ];
  const loglar = () => [...read(K.log, []), ...LOG];
  function logla(tip, mesaj, kod, belge) { const l = read(K.log, []); l.unshift({ id: 904 + l.length, tarih: simdi(), mesaj, kod, sql: '', tip, belge }); write(K.log, l); }

  /* ---------- Gelen e-Faturalar ---------- */
  const g = (ad, ref, birim, qty, price, isk = 0, kdv = 20) => ({ ad, ref, birim, qty, price, isk, kdv, kart: '', kartAd: '' });
  const A = (o) => ({ isyeri: 'ZDTEST', senaryo: 'Ticari Fatura', tip: 'Satış', para: 'TRY', kur: 1, alindi: true, onay: 'Bekliyor', durum: 'İşlenmedi', mesaj: '', hareket: '', cari: '', fatId: 0, oz1: '', oz2: '', ...o });
  const ALINAN = () => [
    A({ id: 7008, no: 'TDR2026000000412', tarih: gun(0), vkn: '1111113201', satici: 'Tedarikçi 1', il: 'İstanbul', alindi: false, lines: [g('Çelik zincir 45 cm', 'ZN-45', 'Adet', 300, 38), g('Kutu (küçük)', 'KT-01', 'Adet', 300, 4.5)] }),
    A({ id: 7007, no: 'CTU2026000000987', tarih: gun(-1), vkn: '1111113202', satici: 'Çelik Takı Üretim A.Ş.', il: 'Kocaeli', alindi: false, lines: [g('Çelik bileklik mamul', 'CB-10', 'Adet', 200, 62, 5)] }),
    A({ id: 7006, no: 'KRG2026000004410', tarih: gun(-2), vkn: '9990000003', satici: 'Örnek Cevizli Lojistik Ltd. Şti.', il: 'İstanbul', senaryo: 'Temel Fatura', onay: '', alindi: false, lines: [g('Aralık taşıma bedeli', 'TSM', 'Adet', 1, 6800)] }),
    A({ id: 7005, no: 'TDR2026000000398', tarih: gun(-4), vkn: '1111113201', satici: 'Tedarikçi 1', il: 'İstanbul', lines: [g('Kolye ucu zirkon', 'KU-07', 'Adet', 150, 74), g('Kutu (küçük)', 'KT-01', 'Adet', 150, 4.5)] }),
    A({ id: 7004, no: 'CTU2026000000961', tarih: '2026-12-22', vkn: '1111113202', satici: 'Çelik Takı Üretim A.Ş.', il: 'Kocaeli', onay: 'Kabul', durum: 'Faturalandı', hareket: 'FTA-201', cari: '320 1 002', fatId: 52038, lines: [{ ...g('İncili broş', 'BR-3', 'Adet', 400, 38), kart: 'BRS-003', kartAd: 'İncili Broş' }] }),
    A({ id: 7003, no: 'ENR2026000120077', tarih: gun(-12), vkn: '9990000021', satici: 'Örnek Gökova Gıda San. Tic. Ltd. Şti.', il: 'Muğla', senaryo: 'Temel Fatura', onay: '', lines: [g('Ofis mutfak malzemesi', 'OF-1', 'Koli', 6, 410, 0, 10)] }),
    A({ id: 7002, no: 'TDR2026000000377', tarih: gun(-16), vkn: '1111113201', satici: 'Tedarikçi 1', il: 'İstanbul', onay: 'Red', mesaj: 'Birim fiyat anlaşmaya uygun değil', lines: [g('Kolye ucu zirkon', 'KU-07', 'Adet', 100, 96)] }),
    A({ id: 7001, no: 'BLL2026000000051', tarih: gun(-21), vkn: '1111111103', satici: 'Mavi Takı Ltd. Şti.', il: 'İzmir', tip: 'İade', senaryo: 'Temel Fatura', onay: '', lines: [g('Gümüş halka küpe iadesi', 'KUP-005', 'Çift', 4, 180)] }),
  ];
  const lnTutar = (l) => round2((l.mal || l.qty * l.price) * (1 - (l.isk || 0) / 100));
  function hesap(r) { const brut = round2(r.lines.reduce((s, l) => s + round2((l.mal || l.qty * l.price)), 0)), net = round2(r.lines.reduce((s, l) => s + lnTutar(l), 0)), kdv = round2(r.lines.reduce((s, l) => s + round2(lnTutar(l) * l.kdv / 100), 0)); return { brut, isk: round2(brut - net), net, kdv, top: round2(net + kdv) }; }
  const alinan = { load: () => read(K.fatura, null) || ALINAN(), save: (l) => write(K.fatura, l) };
  const vknCari = (v) => (Object.entries(CK).find(([, x]) => x.vkn === v) || [''])[0];

  /* ---------- Gelen e-İrsaliyeler ---------- */
  const s = (ad, birim, qty, price) => ({ ad, birim, qty, price, kabul: qty, red: 0, neden: '', kart: '', kartAd: '' });
  const B = (o) => ({ isyeri: 'ZDTEST', tip: 'Sevk', senaryo: 'Temel İrsaliye', para: 'TRY', kur: 1, alindi: true, onay: 'Bekliyor', durum: 'İşlenmedi', hareket: '', cari: '', irsId: 0, mesaj: '', ...o });
  const GELIRS = () => [
    B({ id: 8005, no: 'TDI2026000000233', tarih: gun(0), geldi: `${gun(0)} 08:20`, sevk: gun(0), vkn: '1111113201', satici: 'Tedarikçi 1', alindi: false, lines: [s('Çelik zincir 45 cm', 'Adet', 300, 38), s('Kutu (küçük)', 'Adet', 300, 4.5)] }),
    B({ id: 8004, no: 'CTI2026000000540', tarih: gun(-2), geldi: `${gun(-2)} 14:05`, sevk: gun(-2), vkn: '1111113202', satici: 'Çelik Takı Üretim A.Ş.', alindi: false, lines: [s('Çelik bileklik mamul', 'Adet', 200, 62)] }),
    B({ id: 8003, no: 'TDI2026000000219', tarih: gun(-5), geldi: `${gun(-5)} 11:42`, sevk: gun(-5), vkn: '1111113201', satici: 'Tedarikçi 1', lines: [s('Kolye ucu zirkon', 'Adet', 150, 74)] }),
    B({ id: 8002, no: 'CTI2026000000521', tarih: gun(-10), geldi: `${gun(-10)} 09:30`, sevk: gun(-10), vkn: '1111113202', satici: 'Çelik Takı Üretim A.Ş.', onay: 'Kabul', durum: 'İşlendi', hareket: 'IRS-201', cari: '320 1 002', irsId: 36018, lines: [{ ...s('Çelik bileklik', 'Adet', 300, 62), kart: 'BLZ-002', kartAd: 'Çelik Bileklik' }, { ...s('İnce zincir halhal', 'Adet', 200, 41), kart: 'HLH-012', kartAd: 'İnce Zincir Halhal' }] }),
    B({ id: 8001, no: 'TDI2026000000180', tarih: gun(-18), geldi: `${gun(-18)} 16:10`, sevk: gun(-18), vkn: '1111113201', satici: 'Tedarikçi 1', onay: 'Kısmi Kabul', mesaj: '5 adet hasarlı', lines: [{ ...s('Kolye ucu zirkon', 'Adet', 100, 74), kabul: 95, red: 5, neden: 'Hasarlı ürün' }] }),
  ];
  const gelenIrs = { load: () => read(K.irsaliye, null) || GELIRS(), save: (l) => write(K.irsaliye, l) };

  /* ---------- Gönderdiğimiz irsaliyelere gelen yanıtlar ---------- */
  const yanitSatir = (r, eksik = 0) => r.lines.map((l, i) => ({ sira: i + 1, ad: l.name, qty: l.qty, alinan: l.qty - (i ? 0 : eksik), fazla: 0, red: i ? 0 : eksik, neden: !i && eksik ? 'Hasarlı ürün' : '', kod: !i && eksik ? 'HASAR' : '' }));
  function yanitlar() {
    const L = I.load(), ilk = [36009, 36008, 36007].map((id, i) => { const r = L.find((x) => x.id === id); return r && { id: 601 + i, irsId: id, no: r.no, tarih: r.tarih, saat: '15:3' + i, isyeri: r.isyeri, cari: r.cari, aciklama: i === 1 ? 'Eksik teslim' : 'Tam teslim alındı', durum: i === 1 ? 'Kısmi Kabul' : 'Kabul', lines: yanitSatir(r, i === 1 ? 2 : 0) }; }).filter(Boolean);
    return [...read(K.yanit, []), ...ilk].map((y) => ({ ...y, ettn: ettn('irsaliye', y.irsId) }));
  }
  function yanitEkle(r) { const l = read(K.yanit, []); l.unshift({ id: 610 + l.length, irsId: r.id, no: r.no, tarih: today(), saat: nowTime(), isyeri: r.isyeri, cari: r.cari, aciklama: 'Tam teslim alındı', durum: 'Kabul', lines: yanitSatir(r) }); write(K.yanit, l); }

  /* ---------- Kartlar ---------- */
  const STOK = [['KOL-00000000001', 'Altın Kaplama Çelik Zirkon Minimal Kolye 40cm', 'Adet', 118], ['KOL-00000000002', 'Altın Kaplama Çelik Zirkon Minimal Küpe', 'Adet', 112], ['BLZ-002', 'Çelik Bileklik', 'Adet', 62], ['YZK-010', 'Taşlı Yüzük', 'Adet', 205], ['KUP-005', 'Gümüş Halka Küpe', 'Çift', 104], ['SET-001', 'Kolye-Küpe Hediye Seti', 'Set', 322], ['HLH-012', 'İnce Zincir Halhal', 'Adet', 41], ['BRS-003', 'İncili Broş', 'Adet', 38]].map(([v, n, unit, maliyet]) => ({ v, n, unit, maliyet }));
  const MUH = [{ v: '760 01 001', n: 'Nakliye Gideri' }, { v: '770 01 010', n: 'Ofis Giderleri' }, { v: '153 01 001', n: 'Ambalaj Malzemesi' }];
  const DEPOLAR = [{ v: 'DP001', n: 'Merkez Depo' }, { v: 'DP002', n: 'Şube Depo' }];
  const OZEL = [{ v: 'MGZ', n: 'Mağaza Satışı' }, { v: 'TEL', n: 'Telefonla Satış' }, { v: 'FUAR', n: 'Fuar Satışı' }, { v: 'GDR', n: 'Gider Faturası' }, { v: 'MAL', n: 'Mal Alımı' }];

  window.EBELGE = { kilit, gecisEngel, KULLANICI, ISYERI, CK, cariYaz, cariAd, cariler, mukellef, TEMSILCI, temsilci, GIB, META, meta, metaYaz, ettn, yon, durum, belgeler, durumYaz, yenile, loglar, logla, alinan, hesap, lnTutar, vknCari, gelenIrs, yanitlar, yanitEkle, STOK, MUH, DEPOLAR, OZEL, gun, simdi };
})();
