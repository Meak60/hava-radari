// Ana ekran widget'ı için köprü: kayıtlı konum, yer adı, veri adresi ve telefonun dilindeki yazılar
// yerel BoranWidget eklentisine verilir (yalnız bu cihazda saklanır). Widget veriyi kendisi indirip günceller.
// Android ve iOS uygulamasında (eklenti varsa) çalışır.
(function () {
  const Cap = window.Capacitor;
  const W = Cap && Cap.isNativePlatform && Cap.isNativePlatform() && Cap.Plugins && Cap.Plugins.BoranWidget;
  window.WX_WIDGET = { refresh: () => {} };
  if (!W) return;
  let last = '', names = {}, t = null;
  async function push() {
    const loc = (typeof me !== 'undefined' && me) || (() => { try { return JSON.parse(localStorage.getItem('wx_loc') || 'null'); } catch { return null; } })();
    const lang = { feels: tx('sFeels'), kmh: tx('kmh'), w: {} };
    for (const c of [0, 1, 2, 3, 45, 61, 63, 65, 71, 73, 75, 95, 96]) lang.w[c] = tx('w' + c);
    const url = new URL(typeof DATA_URL !== 'undefined' ? DATA_URL : 'gfs/', location.href).href;
    let cfg;
    if (!loc) cfg = { hint: tx('tapLoc').replace(/^📍\s*/, ''), lang };
    else {
      const key = loc.lat.toFixed(2) + ',' + loc.lon.toFixed(2);
      if (names[key] === undefined && typeof placeName === 'function') {
        try { const i = await placeName(loc.lat, loc.lon); names[key] = (i && (i.name || i.admin)) || ''; } catch { names[key] = ''; }
      }
      cfg = { lat: +loc.lat.toFixed(3), lon: +loc.lon.toFixed(3), name: names[key] || '', url, lang };
    }
    const s = JSON.stringify(cfg);
    if (s === last) return;
    last = s;
    try { await W.update({ cfg: s }); } catch { /* yok say */ }
  }
  window.WX_WIDGET = { refresh: () => { clearTimeout(t); t = setTimeout(push, 1500); } };
  setTimeout(push, 4000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) WX_WIDGET.refresh(); });
})();
