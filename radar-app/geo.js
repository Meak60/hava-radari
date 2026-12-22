// iOS: konum, WebView'in kendi izni ("localhost konumunuzu kullanmak istiyor") yerine
// uygulamanın yerel konum izniyle alınır (@capacitor/geolocation). Uygulama kodu navigator.geolocation'ı aynen kullanır.
// Android ve web'de hiçbir şey değişmez.
(function () {
  const Cap = window.Capacitor;
  const G = Cap && Cap.isNativePlatform && Cap.isNativePlatform() && Cap.getPlatform() === 'ios' && Cap.Plugins && Cap.Plugins.Geolocation;
  if (!G) return;
  const err = (e) => {
    const m = String((e && e.message) || e || '');
    return { code: /denied|permission|not authori[sz]ed|restricted/i.test(m) ? 1 : 2, message: m };
  };
  const ids = new Map();
  let n = 0;
  const geo = {
    getCurrentPosition(ok, fail, opt) { G.getCurrentPosition(opt || {}).then(ok, (e) => fail && fail(err(e))); },
    watchPosition(ok, fail, opt) {
      const id = ++n;
      ids.set(id, undefined);
      G.watchPosition(opt || {}, (p, e) => { if (e) { if (fail) fail(err(e)); } else if (p) ok(p); })
        .then((cid) => { if (ids.get(id) === null) G.clearWatch({ id: cid }); else ids.set(id, cid); })
        .catch((e) => fail && fail(err(e)));
      return id;
    },
    clearWatch(id) { const cid = ids.get(id); if (cid) G.clearWatch({ id: cid }); ids.set(id, null); },
  };
  try { Object.defineProperty(navigator, 'geolocation', { value: geo, configurable: true }); } catch { /* eski davranış kalır */ }
})();
