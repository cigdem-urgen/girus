/* =========================================================
   girus · Sekme hatırlama
   Sayfa yenilenince, geri gelinince, İncele ↔ Düzelt geçişinde ve kayıtlar
   arasında gezerken açık sekme ve kaydırma yeri korunur. Listeden yeni açılan
   kayıt ilk sekmeden başlar. Bilgi yalnız bu tarayıcı sekmesinde durur.
   ========================================================= */
(() => {
  const SEC = 'main [role="tab"], main .pr-nav button', K = 'girus.sekme.' + (location.pathname.split('/').pop() || 'index.html'), KAY = K + '.y';
  const al = (k, d) => { try { return JSON.parse(sessionStorage.getItem(k)) ?? d; } catch (e) { return d; } }, yaz = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* yoksay */ } };
  const kap = (b) => b.closest('[role="tablist"], .pr-nav') || b.parentElement;
  const grup = (b) => { const k = kap(b); return k.id || k.getAttribute('aria-label') || k.className; };
  const kim = (b) => b.id || Object.values(b.dataset).join('|') || b.textContent.trim();
  const secili = (b) => b.getAttribute('aria-selected') === 'true' || b.hasAttribute('aria-current');
  const tur = (performance.getEntriesByType('navigation')[0] || {}).type, yenile = tur === 'reload' || tur === 'back_forward';
  let ayni = false; try { const r = new URL(document.referrer); ayni = r.origin === location.origin && r.pathname === location.pathname; } catch (e) { /* referans yok */ }
  const yeni = /[?&](yeni|kopya)\b/.test(location.search);
  let hazir = false;
  document.addEventListener('click', (e) => { const b = hazir && e.target.closest(SEC); if (b) yaz(K, { ...al(K, {}), [grup(b)]: kim(b) }); }, true);
  window.addEventListener('pagehide', () => yaz(KAY, [location.search, window.scrollY]));
  // Ekranlar DOMContentLoaded'da kurulur; sekme onlardan hemen sonra açılır
  document.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    if (yenile || (ayni && !yeni)) {
      const s = al(K, {});
      // Bir sekme başka sekme grubunu açabilir; bu yüzden iki tur
      for (let t = 0; t < 2; t += 1) Object.entries(s).forEach(([g, k]) => { const b = [...document.querySelectorAll(SEC)].find((x) => grup(x) === g && kim(x) === k); if (b && !secili(b) && !b.disabled) b.click(); });
      const y = al(KAY, null); if (yenile && y && y[0] === location.search) window.scrollTo(0, y[1]);
    } else yaz(K, {});
    hazir = true;
  }));
})();
