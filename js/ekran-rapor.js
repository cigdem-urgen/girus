/* =========================================================
   girus · İrsaliye-Fatura raporları (motor: js/ekran.js)
   Kayıtlar fatura, irsaliye ve müstahsil ekranlarıyla ortaktır.
   Yerel Para seçiliyken tutarlar belge kuruyla TL'ye çevrilir.
   ========================================================= */
(() => {
  const O = window.ORTAK, E = window.EBELGE, F = window.FATURA, I = window.IRSALIYE, M = window.MUSTAHSIL, X = window.EKRAN;
  const { ISY, TARIH, arada, ayBasi, yilBasi, yazdirAlani } = window.EORTAK;
  const { $, $$, esc, toast, today, fmt2, fmtDate, round2, read, write, xlsx, indir, norm } = O;
  // Hareketin yönü: alış/satış ve iadeleri
  const tur = (h) => ({ 'IRS-105': 'Satış İade', 'IRS-201': 'Alış', 'IRS-205': 'Alış' }[h] || (h.startsWith('FTA') ? 'Alış' : 'Satış'));
  // Alış, satış ve iade listenin sekmeleridir
  const YS = (...y) => [{ id: '', ad: 'Tümü' }, ...y.map((id) => ({ id, ad: id }))];
  const cevir = (r, f) => (f.kurTip === 'Yerel Para' ? r.kur || 1 : 1), pb = (r, f) => (f.kurTip === 'Yerel Para' ? 'TRY' : r.para);
  const edurumF = (r) => (F.tipOf(r.hareket) === 'Satış' ? E.durum('fatura', r) : '');
  const edurumI = (r) => (tur(r.hareket) === 'Alış' ? '' : E.durum('irsaliye', r));

  /* ---------- Ortak kriterler ---------- */
  const A = {
    isy: ISY,
    cari: { k: 'cari', ad: 'Cari', t: 'lk', ops: () => E.cariler() }, tem: { k: 'tem', ad: 'Satış Temsilcisi', t: 'lk', ops: E.TEMSILCI },
    harF: { k: 'har', ad: 'Hareket Kodu', t: 'lk', ops: () => Object.entries(F.HAREKET).map(([v, n]) => ({ v, n })) }, harI: { k: 'har', ad: 'Hareket Kodu', t: 'lk', ops: () => Object.entries(I.HAREKET).map(([v, n]) => ({ v, n })) },
    stok: { k: 'stok', ad: 'Stok', t: 'lk', ops: () => E.STOK }, depo: { k: 'depo', ad: 'Depo Kodu', t: 'lk', ops: E.DEPOLAR }, no: { k: 'no', ad: 'Belge No', t: 'metin2' },
    kurTip: { k: 'kurTip', ad: 'Tutarlar', t: 'sec', ops: [{ v: 'Yerel Para', n: 'TL karşılığı' }, { v: 'Belge Para Birimi', n: 'Belge parası' }], def: 'Yerel Para', on: true },
    tarih: (def) => TARIH(def, 'Tarih'), sec: (k, ad, ops) => ({ k, ad, t: 'sec', ops: [{ v: '', n: 'Tümü' }, ...ops] }),
    per: { k: 'per', ad: 'Dönem', t: 'sec', ops: [{ v: 'Yok', n: 'Bölünmesin' }, 'Gün', 'Hafta', 'Ay', 'Yıl'], def: 'Yok', on: true },
  };
  const YON = YS('Satış', 'Alış', 'Satış İade'), YON2 = YS('Satış', 'Alış'), EF = ['Hazır', 'Gönderildi', 'Onaylandı', 'Hatalı', 'İptal'], EI = ['Hazır', 'Onay Bekliyor', 'Onaylandı', 'Hatalı'];
  const uy = (r, f) => (!f.isy || r.isyeri === f.isy) && (!f.cari || r.cari === f.cari) && arada(r.tarih, f.tarih) && (!f.no || arada(r.no, f.no)) && (!f.har || r.hareket === f.har) && (!f.tem || E.temsilci(r) === f.tem) && (!f.yon || tur(r.hareket) === f.yon);
  const temAd = (r) => (E.TEMSILCI.find((x) => x.v === E.temsilci(r)) || { n: '' }).n;
  const faturalar = (f) => F.load().filter((r) => uy(r, f) && (!f.ed || edurumF(r) === f.ed) && (!f.kay || (r.kaynak || 'Elle') === f.kay) && (f.ed === 'İptal' || r.durum !== 'İptal')).sort((a, b) => b.tarih.localeCompare(a.tarih) || b.id - a.id);
  const irsaliyeler = (f) => I.load().filter((r) => uy(r, f) && (!f.ed || edurumI(r) === f.ed) && (!f.fd || r.durum === f.fd)).sort((a, b) => b.tarih.localeCompare(a.tarih) || b.id - a.id);
  // Fatura satırına düşen net tutar ve KDV: belge toplamı satırlara oranlanır
  const kalemler = (r, f) => { const k = cevir(r, f), net = F.net(r), kdv = F.total(r) - net; return r.lines.map((l, i) => { const t = (F.iade(r.hareket) ? -1 : 1) * (l.mal || l.qty * l.price); return { l, i, net: round2(t * k), kdv: round2((net ? (kdv * t) / net : 0) * k) }; }); };
  const stokUy = (l, f) => (!f.stok || l.code === f.stok) && (!f.depo || l.depot === f.depo);
  const maliyet = (code) => (E.STOK.find((x) => x.v === code) || {}).maliyet;

  const BEL = [{ k: 'yon', ad: 'Alış/Satış', w: 100, sec: true }, { k: 'tarih', ad: 'Tarih', w: 104, t: 'tarih' }, { k: 'no', ad: 'Belge No', w: 178 }, { k: 'hareketAd', ad: 'Hareket', w: 170, sec: true }, { k: 'cari', ad: 'Cari Kodu', w: 100, gizli: true }, { k: 'cariAd', ad: 'Cari Adı', w: 190 }];
  const bel = (r, H, f) => ({ id: r.id, yon: tur(r.hareket), tarih: r.tarih, no: r.no, hareketAd: H[r.hareket] || r.hareket, cari: r.cari, cariAd: E.cariAd(r.cari), temAd: temAd(r), bpara: r.para, bkur: r.kur || 1, para: pb(r, f) });
  const SON = [{ k: 'temAd', ad: 'Satış Temsilcisi', w: 140, sec: true, gizli: true }, { k: 'bpara', ad: 'Belge Para', w: 96, sec: true, gizli: true }, { k: 'bkur', ad: 'Kur', w: 84, t: 'num', gizli: true }];
  const TUT = [{ k: 'net', ad: 'Mal Tutar', w: 130, t: 'para', top: true }, { k: 'kdv', ad: 'KDV Tutar', w: 120, t: 'para', top: true }, { k: 'toplam', ad: 'Genel Toplam', w: 136, t: 'para', top: true }];
  const KAL = [{ k: 'code', ad: 'Stok/Muhasebe Kodu', w: 160 }, { k: 'name', ad: 'Stok/Muhasebe Adı', w: 250 }, { k: 'depot', ad: 'Depo', w: 80, sec: true }, { k: 'qty', ad: 'Miktar', w: 100, t: 'num', top: true }, { k: 'unit', ad: 'Birim', w: 76, sec: true }, { k: 'fiyat', ad: 'Birim Fiyat', w: 110, t: 'para' }];

  /* ---------- Raporun ortak davranışı ---------- */
  function rapor(anahtar, d) {
    X.tanim(anahtar, () => {
      const SAB = `girus.raporSablon.${anahtar}`, ad = d.baslik, dosya = anahtar + '-' + today(), S = () => read(SAB, []); let zam = null;
      const kriter = (ctx) => ctx.d.alan.filter((a) => a.t !== 'sw' && a.t !== 'coklu').map((a) => { const v = ctx.f[a.k], x = Array.isArray(v) ? v.filter(Boolean).map((y) => (a.t === 'tarih2' ? fmtDate(y) : y)).join(' – ') : v; return x ? `${a.ad}: ${x}` : ''; }).filter(Boolean).join(' · ');
      const hazir = (ctx, is) => (ctx.shown.length ? is(ctx.gor(), ctx.shown) : toast('Aktarılacak kayıt yok', 'error'));
      const dis = (ctx, c, x) => { const v = ctx.ham(c, x); return ctx.sayi(c) ? (typeof v === 'number' ? v : '') : ctx.metin(c, x); };
      const gorunum = () => { $('#rGor').innerHTML = '<div class="menu__title">Kayıtlı görünümler</div>' + (S().map((x, i) => `<div class="ek-gor"><button type="button" data-gor="${i}">${esc(x.ad)}</button><button type="button" data-gsil="${i}" aria-label="${esc(x.ad)} görünümünü sil" title="Sil">${O.ic('trash')}</button></div>`).join('') || '<p class="menu__note">Filtreleri ayarlayıp görünüm olarak kaydedin, sonra tek tıkla açın.</p>') + `<hr class="menu__sep"><button type="button" data-gkay>${O.ic('save')}Bu filtreleri kaydet</button>`; };
      const paylas = (ctx, tel) => hazir(ctx, async (g, l) => { const v = await ctx.sor({ baslik: tel ? 'WhatsApp ile gönder' : 'Mail ile gönder', metin: `Ek: ${dosya}.xlsx · ${l.length} kayıt. Prototipte gerçek gönderim yapılmaz.`, alan: [{ k: 'kime', ad: tel ? 'Cep telefonu' : 'E-posta', t: 'metin', req: true }, { k: 'mesaj', ad: 'Mesaj', t: 'uzun', val: `${ad} ektedir.` }], onay: 'Gönder', ikon: tel ? 'phone' : 'mail', kontrol: (x) => ((tel ? /^0?5\d{9}$/.test(x.kime.replace(/\D/g, '')) : /^\S+@\S+\.\S+$/.test(x.kime)) ? '' : tel ? 'Geçerli bir cep telefonu girin' : 'Geçerli bir e-posta girin') }); if (v) toast(`${tel ? 'WhatsApp mesajı' : 'Mail'} hazırlandı (prototip: gönderilmedi)`); });
      const IS = {
          excel: (ctx) => hazir(ctx, (g, l) => { indir(dosya + '.xlsx', xlsx(ad, [g.map((c) => c.ad), ...l.map((r) => g.map((c) => dis(ctx, c, r)))], g.map((c) => Math.round((c.w || 130) / 8)))); toast(`${l.length} kayıt Excel’e aktarıldı`, 'success'); }),
          xml: (ctx) => hazir(ctx, (g, l) => { indir(dosya + '.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<Rapor ad="${esc(ad)}" tarih="${today()}">\n${l.map((r) => `  <Kayit>\n${g.map((c) => { const v = ctx.ham(c, r); return `    <Alan ad="${esc(c.ad)}">${esc(v ?? '')}</Alan>`; }).join('\n')}\n  </Kayit>`).join('\n')}\n</Rapor>\n`, 'application/xml'); toast(`${l.length} kayıt XML’e aktarıldı`, 'success'); }),
          pdf: (ctx) => hazir(ctx, (g, l) => yazdirAlani(`<div class="ek-rapor"><h1>${esc(ad)}</h1><p>${esc(kriter(ctx))}</p><table><thead><tr>${g.map((c) => `<th class="${ctx.sayi(c) ? 'num' : ''}">${esc(c.ad)}</th>`).join('')}</tr></thead><tbody>${l.map((r) => `<tr>${g.map((c) => `<td class="${ctx.sayi(c) ? 'num' : ''}">${esc(ctx.metin(c, r))}</td>`).join('')}</tr>`).join('')}</tbody><tfoot>${$('#ekTablo tfoot').innerHTML}</tfoot></table></div>`, 'A4 landscape')),
          mail: (ctx) => paylas(ctx, false), wa: (ctx) => paylas(ctx, true),
      };
      const m = (id, i, t) => `<button type="button" data-ris="${id}">${O.ic(i)}${t}</button>`;
      return {
        ...d, ikon: 'chart', araIpucu: 'Raporda ara',
        basHtml: `<div class="dropdown"><button class="btn" type="button" data-dropdown aria-haspopup="true" aria-expanded="false">${O.ic('save', '')}Görünümler${O.ic('chevron-down')}</button><div class="menu menu--right" id="rGor"></div></div><div class="dropdown"><button class="btn${(d.dugme || []).some((b) => b.cls) ? '' : ' btn--primary'}" type="button" data-dropdown aria-haspopup="true" aria-expanded="false">${O.ic('download', '')}Dışa Aktar${O.ic('chevron-down')}</button><div class="menu menu--right" id="rDis">${m('excel', 'download', 'Excel')}${m('pdf', 'file', 'PDF / Yazdır')}${m('xml', 'file', 'XML')}<hr class="menu__sep">${m('mail', 'mail', 'Mail ile gönder')}${m('wa', 'phone', 'WhatsApp ile gönder')}<hr class="menu__sep"><label class="ek-oto"><input type="checkbox" id="rYenile">Dakikada bir yenile</label></div></div>`,
        kuruldu(ctx) {
          gorunum(); const kapa = () => $$('.dropdown.is-open').forEach((x) => x.classList.remove('is-open'));
          $('#rGor').addEventListener('click', async (e) => {
            const a = e.target.closest('[data-gor]'), s = e.target.closest('[data-gsil]');
            if (a) { const x = S()[+a.dataset.gor]; kapa(); ctx.yaz({ ...ctx.varsayilan(), ...x.f }); if (x.s !== undefined && ctx.d.sekme) ctx.sekmeAc(x.s); else ctx.uygula(); return toast(`“${x.ad}” açıldı`); }
            if (s) { const l = S(), [x] = l.splice(+s.dataset.gsil, 1); write(SAB, l); e.stopPropagation(); gorunum(); return toast(`“${x.ad}” silindi`); }
            if (e.target.closest('[data-gkay]')) { kapa(); const v = await ctx.sor({ baslik: 'Görünümü kaydet', alan: [{ k: 'ad', ad: 'Görünüm adı', t: 'metin', req: true }], onay: 'Kaydet' }); if (!v) return; write(SAB, [...S().filter((x) => norm(x.ad) !== norm(v.ad)), { ad: v.ad, f: ctx.degerler(), s: ctx.ara ?? undefined }]); gorunum(); toast(`“${v.ad}” kaydedildi`, 'success'); }
          });
          $('#rDis').addEventListener('click', (e) => { const b = e.target.closest('[data-ris]'); if (b) { kapa(); IS[b.dataset.ris](ctx); } });
          $('#rYenile').addEventListener('change', (e) => { clearInterval(zam); if (e.target.checked) zam = setInterval(() => ctx.yenile(), 60000); toast(e.target.checked ? 'Rapor dakikada bir yenilenecek' : 'Otomatik yenileme kapandı'); });
        },
      };
    });
  }

  Object.assign(window.EORTAK, { rapor, RA: A });

  /* ---------- Raporlar ---------- */
  rapor('rapor-mustahsil', {
    baslik: 'Müstahsil Makbuz Listesi', aciklama: 'Müstahsil makbuzları, kesintileri ve ödenecek tutarları.',
    sekme: [{ id: '', ad: 'Tümü' }, { id: 'Hazır', ad: 'Hazır' }, { id: 'Gönderildi', ad: 'Gönderildi' }, { id: 'Onaylandı', ad: 'Onaylandı' }, { id: 'İptal', ad: 'İptal' }],
    alan: [A.isy, { ...A.cari, ops: () => Object.entries(M.URETICI).map(([v, n]) => ({ v, n })) }, { k: 'har', ad: 'Hareket Kodu', t: 'lk', ops: () => Object.entries(M.HAREKET).map(([v, n]) => ({ v, n })) }, A.tarih(ayBasi), { ...A.no }, A.kurTip],
    veri: (f, id) => M.load().filter((r) => (!f.isy || r.isyeri === f.isy) && (!f.cari || r.cari === f.cari) && arada(r.tarih, f.tarih) && arada(r.no, f.no) && (!f.har || r.hareket === f.har) && (id ? r.durum === id : r.durum !== 'İptal')).sort((a, b) => b.tarih.localeCompare(a.tarih) || b.id - a.id).map((r) => { const c = M.calc(r), k = cevir(r, f), z = (n) => round2(n * k); return { id: r.id, tarih: r.tarih, no: r.no, hareketAd: M.HAREKET[r.hareket], cari: r.cari, cariAd: M.URETICI[r.cari], durum: r.durum, para: pb(r, f), mal: z(c.mal), stopaj: z(c.stopaj), borsa: z(c.borsa), bagkur: z(c.bagkur), fon: z(c.fon), kesinti: z(c.kesinti), odenecek: z(c.odenecek) }; }),
    kolon: [...BEL.slice(1), { k: 'durum', ad: 'e-Belge Durum', w: 120, t: 'durum' }, { k: 'mal', ad: 'Mal Tutar', w: 130, t: 'para', top: true }, { k: 'stopaj', ad: 'Stopaj', w: 110, t: 'para', top: true }, { k: 'borsa', ad: 'Borsa', w: 100, t: 'para', top: true }, { k: 'bagkur', ad: 'Bağ-Kur', w: 110, t: 'para', top: true }, { k: 'fon', ad: 'Fon', w: 100, t: 'para', top: true, gizli: true }, { k: 'kesinti', ad: 'Kesinti Toplamı', w: 130, t: 'para', top: true, gizli: true }, { k: 'odenecek', ad: 'Ödenecek', w: 136, t: 'para', top: true }],
  });
  const irsSatir = (r, f) => ({ ...bel(r, I.HAREKET, f), durum: r.durum, ed: edurumI(r), net: round2(I.total(r) * cevir(r, f)), say: r.lines.length });
  const irsKolon = [...BEL, { k: 'durum', ad: 'Fatura Durum', w: 116, t: 'durum' }, { k: 'ed', ad: 'e-İrsaliye Durum', w: 130, t: 'durum' }, ...SON, { k: 'say', ad: 'Kalem', w: 80, t: 'num', gizli: true }, { ...TUT[0], ad: 'Tutar' }];
  rapor('rapor-irsaliye', { baslik: 'İrsaliye Listesi', aciklama: 'Kriterlere uyan alış ve satış irsaliyeleri.', sekme: YON, alan: [A.isy, A.cari, A.tem, A.harI, A.tarih(yilBasi), A.no, A.sec('fd', 'Fatura Durum', ['İrsaliye', 'Faturalandı']), A.sec('ed', 'e-İrsaliye Durum', EI), A.kurTip], veri: (f, id) => irsaliyeler({ ...f, yon: id }).map((r) => irsSatir(r, f)), kolon: irsKolon });
  rapor('rapor-irsaliye-kalem', { baslik: 'İrsaliye Kalemleri Listesi', aciklama: 'İrsaliyelerin kalem dökümü.', sekme: YON, alan: [A.isy, A.cari, A.tem, A.harI, A.stok, A.depo, A.tarih(ayBasi), A.no, A.sec('fd', 'Fatura Durum', ['İrsaliye', 'Faturalandı']), A.sec('ed', 'e-İrsaliye Durum', EI), A.kurTip],
    veri: (f, id) => irsaliyeler({ ...f, yon: id }).flatMap((r) => r.lines.map((l, i) => ({ l, i })).filter((x) => stokUy(x.l, f)).map(({ l, i }) => ({ ...irsSatir(r, f), _k: i, ...l, fiyat: round2(l.price * cevir(r, f)), net: round2((l.mal || l.qty * l.price) * cevir(r, f)) }))), kolon: [...BEL, ...KAL, ...irsKolon.slice(6, 8).map((c) => ({ ...c, gizli: true })), ...SON, { ...TUT[0], ad: 'Tutar' }] });
  rapor('rapor-faturalanmayan', { baslik: 'Fatura Edilmeyen İrsaliye Listesi', aciklama: 'Henüz faturaya dönüşmemiş irsaliyeler ve bekleme süreleri.', sekme: YON, alan: [A.isy, A.cari, A.tem, A.harI, A.tarih(ayBasi), { ...A.no, ad: 'İrsaliye No' }, A.kurTip],
    veri: (f, id) => irsaliyeler({ ...f, fd: 'İrsaliye', yon: id }).map((r) => ({ ...irsSatir(r, f), gun: Math.max(0, Math.round((new Date(today()) - new Date(r.tarih)) / 864e5)) })), kolon: [...BEL, { k: 'gun', ad: 'Bekleme (gün)', w: 120, get: (r) => r.gun, t: 'adet' }, ...irsKolon.slice(7)] });
  const fatSatir = (r, f) => { const k = cevir(r, f), net = round2(F.net(r) * k), top = round2(F.total(r) * k); return { ...bel(r, F.HAREKET, f), ed: edurumF(r), kaynak: r.kaynak || 'Elle', vade: r.vade, net, kdv: round2(top - net), toplam: top }; };
  const KAY = ['İrsaliye', 'Sipariş', 'Elle', 'e-Fatura', 'e-Arşiv'];
  rapor('rapor-fatura', { baslik: 'Fatura Listesi', aciklama: 'Kriterlere uyan alış ve satış faturaları.', sekme: YON2, alan: [A.isy, A.cari, A.tem, A.harF, A.tarih(yilBasi), { ...A.no, ad: 'Fatura No' }, A.sec('ed', 'e-Fatura Durum', EF), A.sec('kay', 'Kaynak Program', KAY), A.kurTip], veri: (f, id) => faturalar({ ...f, yon: id }).map((r) => fatSatir(r, f)), kolon: [...BEL, { k: 'vade', ad: 'Vade Tarihi', w: 104, t: 'tarih', gizli: true }, { k: 'ed', ad: 'e-Fatura Durum', w: 124, t: 'durum' }, { k: 'kaynak', ad: 'Kaynak', w: 100, sec: true, gizli: true }, ...SON, ...TUT] });
  rapor('rapor-efatura-durum', { baslik: 'e-Fatura Durum Listesi', aciklama: 'Satış faturalarının e-belge şekli, profili ve GİB durumu.', sekme: [{ id: '', ad: 'Tümü' }, { id: 'Hazır', ad: 'Hazır' }, { id: 'Gönderildi', ad: 'Gönderildi' }, { id: 'Onaylandı', ad: 'Onaylandı' }, { id: 'Hatalı', ad: 'Hatalı', uyari: true }, { id: 'İptal', ad: 'İptal' }], alan: [A.isy, A.cari, A.tarih(ayBasi), A.sec('prof', 'e-Fatura Profil', ['Ticari Fatura', 'İhracat', 'e-Arşiv Fatura'])],
    veri: (f, id) => E.belgeler('fatura').filter((r) => (!f.isy || r.isyeri === f.isy) && (!f.cari || r.cari === f.cari) && arada(r.tarih, f.tarih) && (!id || r.eDurum === id) && (!f.prof || r.senaryo === f.prof)).sort((a, b) => b.id - a.id), kolon: [{ k: 'eDurum', ad: 'e-Fatura Durum', w: 124, t: 'durum' }, { k: 'sekil', ad: 'e-Belge Şekli', w: 116, sec: true }, { k: 'senaryo', ad: 'Profil', w: 130, sec: true }, ...BEL.slice(1), { k: 'gonderim', ad: 'Gönderim', w: 130, t: 'tarih' }, { k: 'toplam', ad: 'Genel Toplam', w: 136, t: 'para', top: true }, { k: 'hata', ad: 'Hata', w: 260 }, { k: 'ettn', ad: 'ETTN', w: 310, gizli: true }] });
  rapor('rapor-fatura-kalem', { baslik: 'Fatura Kalemler Listesi', aciklama: 'Faturaların kalem dökümü.', sekme: YON2, alan: [A.isy, A.cari, A.tem, A.harF, A.stok, A.depo, A.tarih(ayBasi), A.no, A.sec('ed', 'e-Fatura Durum', EF), A.sec('kay', 'Kaynak Program', KAY), A.kurTip],
    veri: (f, id) => faturalar({ ...f, yon: id }).flatMap((r) => kalemler(r, f).filter((x) => stokUy(x.l, f)).map((x) => ({ ...fatSatir(r, f), _k: x.i, ...x.l, fiyat: round2(x.l.price * cevir(r, f)), net: x.net, kdv: x.kdv, toplam: round2(x.net + x.kdv) }))), kolon: [...BEL, ...KAL, { k: 'ed', ad: 'e-Fatura Durum', w: 124, t: 'durum', gizli: true }, ...SON, ...TUT] });
  rapor('rapor-vergi', { baslik: 'Vergi Listesi', aciklama: 'Faturaların KDV matrahı ve tutarı.', sekme: [{ id: 'icmal', ad: 'Orana göre icmal' }, { id: 'detay', ad: 'Fatura detayı' }], alan: [A.isy, A.tarih(ayBasi), { k: 'yon', ad: 'Fatura', t: 'sec', ops: [{ v: '', n: 'Tümü' }, 'Satış', 'Alış'], on: true }, A.kurTip, A.cari, A.harF],
    kolonlar: (f, id) => (id === 'detay' ? VERGI.filter((c) => c.k !== 'say') : VERGI.filter((c) => !['tarih', 'no', 'cariAd'].includes(c.k))), get kolon() { return VERGI; },
    veri(f, id) {
      const l = faturalar(f).map((r) => { const s = fatSatir(r, f), o = s.net ? Math.round((s.kdv / s.net) * 100) : 0; return { ...s, vergi: 'KDV', oran: o, say: 1 }; }); if (id === 'detay') return l;
      const g = {}; l.forEach((r) => { const k = `${r.yon}|${r.oran}|${r.para}`; g[k] = g[k] || { id: k, ad: `${r.yon} · KDV %${r.oran}`, yon: r.yon, vergi: 'KDV', oran: r.oran, para: r.para, net: 0, kdv: 0, toplam: 0, say: 0 }; ['net', 'kdv', 'toplam', 'say'].forEach((x) => { g[k][x] = round2(g[k][x] + r[x]); }); }); return Object.values(g);
    } });
  const VERGI = [{ k: 'yon', ad: 'Alış/Satış', w: 110, sec: true }, { k: 'vergi', ad: 'Vergi', w: 90, sec: true }, { k: 'oran', ad: 'Oran', w: 90, t: 'yuzde' }, { k: 'tarih', ad: 'Tarih', w: 110, t: 'tarih' }, { k: 'no', ad: 'Fatura No', w: 178 }, { k: 'cariAd', ad: 'Cari Adı', w: 210 }, { k: 'say', ad: 'Fatura Sayısı', w: 120, get: (r) => r.say, t: 'adet', top: false }, { ...TUT[0], ad: 'Matrah' }, { ...TUT[1], ad: 'Vergi Tutarı' }, TUT[2]];

  /* ---------- Gruplu raporlar ---------- */
  const donem = (t, p) => { if (p === 'Ay') return t.slice(0, 7).split('-').reverse().join('.'); if (p === 'Yıl') return t.slice(0, 4); if (p === 'Gün') return fmtDate(t); const d = new Date(t + 'T12:00:00'), g = (d.getDay() + 6) % 7; d.setDate(d.getDate() - g + 3); const y = d.getFullYear(), i = new Date(y, 0, 4, 12); return `${y} / ${String(1 + Math.round(((d - i) / 864e5 - 3 + ((i.getDay() + 6) % 7)) / 7)).padStart(2, '0')}. hafta`; };
  const siraD = (t, p) => (p === 'Ay' ? t.slice(0, 7) : p === 'Yıl' ? t.slice(0, 4) : p === 'Gün' ? t : donem(t, p));
  const GRUP = { g_stok: ['Stok/Hizmet', (x) => `${x.l.code} · ${x.l.name}`, 300], g_cari: ['Cari', (x) => `${x.r.cari} · ${E.cariAd(x.r.cari)}`, 240], g_har: ['Hareket', (x) => F.HAREKET[x.r.hareket] || x.r.hareket, 200], g_depo: ['Depo', (x) => x.l.depot || '-', 100], g_tem: ['Satış Temsilcisi', (x) => temAd(x.r), 170], g_il: ['Şehir', (x) => (E.CK[x.r.cari] || {}).il || '-', 130] };
  const grupAlan = (def) => [{ k: 'grup', ad: 'Kırılım', t: 'coklu', ops: Object.entries(GRUP).map(([k, [ad]]) => ({ k, ad, def: def.includes(k) })) }];
  function grupla(f, satis) {
    const g = new Map();
    faturalar(f).filter((r) => !satis || tur(r.hareket) === 'Satış').forEach((r) => kalemler(r, f).filter((x) => stokUy(x.l, f)).forEach((x) => {
      const o = { r, l: x.l }, a = { per: f.per === 'Yok' ? '' : donem(r.tarih, f.per), sira: f.per === 'Yok' ? '' : siraD(r.tarih, f.per), yon: tur(r.hareket) };
      Object.entries(GRUP).forEach(([k, [, fn]]) => { a[k] = f[k] ? fn(o) : ''; });
      const id = JSON.stringify([a, pb(r, f), f.g_stok ? x.l.unit : '']), y = g.get(id) || { id, ...a, para: pb(r, f), birim: f.g_stok ? x.l.unit : '', qty: 0, net: 0, kdv: 0, toplam: 0, maliyet: 0, eksik: false, fat: new Set() };
      const q = (F.iade(r.hareket) ? -1 : 1) * x.l.qty * (+x.l.carpan || 1); y.qty += q; y.net += x.net; y.kdv += x.kdv; y.toplam += x.net + x.kdv; y.fat.add(r.id);
      // Maliyet TL kartından gelir; belge parasında çalışırken kura bölünür
      const m = maliyet(x.l.code); if (m === undefined) y.eksik = true; else y.maliyet += (q * m) / (f.kurTip === 'Yerel Para' ? 1 : r.kur || 1); g.set(id, y);
    }));
    return [...g.values()].map((y) => { ['net', 'kdv', 'toplam', 'maliyet'].forEach((k) => { y[k] = round2(y[k]); }); y.say = y.fat.size; y.ort = y.qty ? round2(y.net / y.qty) : 0; y.kar = round2(y.net - y.maliyet); y.oran = y.net ? round2((y.kar / y.net) * 100) : 0; y.uyari = y.eksik ? 'Maliyeti olmayan kalem var' : ''; return y; }).sort((a, b) => a.sira.localeCompare(b.sira) || b.net - a.net);
  }
  const GK = [{ k: 'per', ad: 'Periyot', w: 130 }, { k: 'yon', ad: 'Alış/Satış', w: 100, sec: true }, ...Object.entries(GRUP).map(([k, [ad, , w]]) => ({ k, ad, w }))];
  const gkolon = (f, son) => [...GK.filter((c) => (c.k === 'per' ? f.per !== 'Yok' : c.k === 'yon' || f[c.k])), ...son];
  const PER = [{ k: 'say', ad: 'Fatura Sayısı', w: 120, t: 'adet' }, { k: 'qty', ad: 'Miktar', w: 110, t: 'num', top: true }, { k: 'birim', ad: 'Birim', w: 80 }, { k: 'ort', ad: 'Ort. Birim Fiyat', w: 130, t: 'para' }, ...TUT];
  const KAR = [{ k: 'qty', ad: 'Miktar', w: 100, t: 'num', top: true }, { k: 'birim', ad: 'Birim', w: 76 }, { k: 'net', ad: 'Net Satış', w: 130, t: 'para', top: true }, { k: 'maliyet', ad: 'Maliyet', w: 130, t: 'para', top: true }, { k: 'kar', ad: 'Kâr', w: 130, t: 'para', top: true }, { k: 'oran', ad: 'Kâr Oranı', w: 100, t: 'yuzde' }, { k: 'uyari', ad: 'Uyarı', w: 200 }];
  rapor('rapor-periyodik', { baslik: 'Periyodik Fatura Analizi', aciklama: 'Fatura tutarlarını döneme ve seçilen kırılımlara göre toplar.', sekme: YON2, alan: [A.isy, A.cari, A.stok, A.harF, A.depo, A.tem, { ...A.tarih(yilBasi) }, { ...A.kurTip }, { ...A.per, def: 'Ay' }, ...grupAlan(['g_cari'])], veri: (f, id) => grupla({ ...f, yon: id }), kolonlar: (f) => gkolon(f, PER), kolon: [...GK, ...PER] });
  rapor('rapor-karlilik', { baslik: 'Satış Karlılık Raporu', aciklama: 'Net satış ile örnek stok maliyetlerini karşılaştırır.', alan: [A.isy, A.cari, A.stok, A.harF, A.depo, A.tem, { ...A.tarih(yilBasi) }, { ...A.kurTip }, A.per, ...grupAlan(['g_stok'])], veri: (f) => grupla(f, true), kolonlar: (f) => gkolon(f, KAR), kolon: [...GK, ...KAR] });
})();
