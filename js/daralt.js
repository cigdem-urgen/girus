/* =========================================================
   girus · Daralan kart
   <section class="card" data-daralt="Filtreler"> özet satırına iner; dolu alanlar
   özette görünür, "Değiştir" ile açılır. İçindeki bir alan hatalıysa kendiliğinden açılır.
   ========================================================= */
(() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tarih = (v) => (/^\d{4}-\d\d-\d\d$/.test(v) ? v.split('-').reverse().join('.') : v);
  document.querySelectorAll('[data-daralt]').forEach((kart, i) => {
    const bas = kart.querySelector('.card__head'), id = 'daralt' + i;
    bas.insertAdjacentHTML('beforeend', `<div class="dk-ozet"></div><button class="btn btn--sm" type="button" aria-expanded="false">Değiştir</button>`);
    const ozet = bas.querySelector('.dk-ozet'), btn = bas.lastElementChild; kart.id = kart.id || id;
    const yaz = () => {
      ozet.innerHTML = [...kart.querySelectorAll('.frow')].map((f) => {
        const L = f.querySelector('.form__label'); if (!L) return '';
        const g = [...f.querySelectorAll('input:not([type="checkbox"]):not([data-lk-name]), select')], v = g.map((x) => (x.tagName === 'SELECT' ? (x.value ? x.options[x.selectedIndex].text : '') : tarih(x.value.trim())));
        const ad = f.querySelector('[data-lk-name]'), oku = g.some((x) => x.type === 'date') || g.length > 1 && v.every(Boolean) ? v.filter(Boolean).join(' – ') : ad && ad.value ? ad.value : v.filter(Boolean).join(' ');
        return oku ? `<span><small>${esc(L.textContent.replace('*', '').trim())}</small>${esc(oku)}</span>` : '';
      }).join('') || '<span><small>Filtre uygulanmadı</small></span>';
    };
    const ac = (on) => { kart.classList.toggle('is-dar', !on); btn.setAttribute('aria-expanded', String(on)); btn.textContent = on ? 'Daralt' : 'Değiştir'; yaz(); };
    btn.addEventListener('click', () => { ac(kart.classList.contains('is-dar')); if (!kart.classList.contains('is-dar')) { const x = kart.querySelector('.input:not([readonly]), select'); if (x) x.focus(); } });
    kart.querySelectorAll('.card__foot .btn').forEach((b) => b.addEventListener('click', () => setTimeout(yaz)));
    new MutationObserver((l) => { if (l.some((m) => m.target.classList.contains('is-invalid')) && kart.classList.contains('is-dar')) ac(true); }).observe(kart, { subtree: true, attributes: true, attributeFilter: ['class'] });
    setTimeout(() => ac(kart.hasAttribute('data-acik')));
    kart.addEventListener('daralt', () => ac(false));
  });
})();
