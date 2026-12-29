/* =========================================================
   girus · Adres alanı
   Tek satır görünür; "+" ikinci ve üçüncü satırı açar, "×" satırı kaldırır
   ve alttakini yukarı alır. Kayıttan ya da cari karttan dolan satırlar
   kendiliğinden görünür. Alan kimlikleri (…1, …2, …3) değişmez.
   <div class="form__fields adres" data-adres> üç .adres__s satırı taşır.
   ========================================================= */
(() => {
  const P = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  document.querySelectorAll('[data-adres]').forEach((kap) => {
    const S = [...kap.querySelectorAll('.adres__s')], G = S.map((s) => s.querySelector('input')), ekle = kap.querySelector('.adres__ekle');
    let acik = 1;
    const dolu = () => G.reduce((n, g, i) => (P.get.call(g).trim() ? i + 1 : n), 1);
    const ciz = () => {
      S.forEach((s, i) => { s.hidden = i >= acik; });
      S[acik - 1].appendChild(ekle); ekle.hidden = acik === S.length;
    };
    // Kodla yazılan değerler de satırları açar ya da kapatır
    let y = false; const tazele = () => { if (y) return; y = true; queueMicrotask(() => { y = false; const n = dolu(); if (n !== acik) { acik = n; ciz(); } }); };
    G.forEach((g) => Object.defineProperty(g, 'value', { configurable: true, get() { return P.get.call(this); }, set(v) { P.set.call(this, v); tazele(); } }));
    ekle.addEventListener('click', () => { if (acik < S.length) { acik += 1; ciz(); G[acik - 1].focus(); } });
    kap.addEventListener('click', (e) => {
      const b = e.target.closest('.adres__sil'); if (!b) return;
      const i = S.indexOf(b.closest('.adres__s'));
      for (let k = i; k < G.length; k += 1) P.set.call(G[k], k + 1 < G.length ? P.get.call(G[k + 1]) : '');
      acik -= 1; ciz(); G[i].dispatchEvent(new Event('input', { bubbles: true })); G[i - 1].focus();
    });
    kap.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target === G[acik - 1] && !e.target.dataset.lk && acik < S.length && e.target.value.trim() && !e.target.readOnly) { e.preventDefault(); ekle.click(); } });
    acik = dolu(); ciz();
  });
})();
