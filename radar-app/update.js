// Güncelleme bildirimi: uygulama açıldığında mağazada daha yeni bir sürüm var mı bakar.
// Varsa küçük bir pencereyle haber verir: "Güncelle" → Android'de Google Play'in uygulama içi güncellemesi,
// iOS'ta App Store sayfası. "Sonra" denirse aynı sürüm için bir gün sonra tekrar hatırlatır.
// Ayrıca "Hakkında" penceresine "Uygulamayı değerlendir" düğmesi ekler (mağaza sayfasını açar).
// Sadece Android/iOS uygulamasında çalışır (@capawesome/capacitor-app-update, MIT).
(function () {
  const Cap = window.Capacitor;
  const U = Cap && Cap.isNativePlatform && Cap.isNativePlatform() && Cap.Plugins && Cap.Plugins.AppUpdate;
  if (!U) return;
  const IOS = Cap.getPlatform() === 'ios';
  const APPLE_ID = '6848788857';
  const KEY = 'wx_upd', DAY = 864e5;

  const store = () => Promise.resolve(U.openAppStore(IOS ? { appId: APPLE_ID } : {})).catch(() => {});

  // "Hakkında" içinde değerlendirme düğmesi
  const row = document.querySelector('#about .row');
  if (row) {
    const b = document.createElement('button');
    b.id = 'rateBtn';
    b.textContent = '⭐ ' + tx('rateApp');
    b.onclick = store;
    row.insertBefore(b, row.firstChild);
  }

  function newer(a, b) { // a > b ?
    const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
      const d = (x[i] || 0) - (y[i] || 0);
      if (d) return d > 0;
    }
    return false;
  }

  function show(ver, update) {
    if (document.getElementById('upd')) return;
    const d = document.createElement('div');
    d.id = 'upd';
    d.setAttribute('role', 'dialog');
    d.innerHTML = '<div class="box"><div class="ic">⬆️</div><b></b><p></p><div class="row"><button class="later"></button><button class="go"></button></div></div>';
    d.querySelector('b').textContent = tx('updTitle');
    d.querySelector('p').textContent = tx('updText');
    d.querySelector('.later').textContent = tx('updLater');
    d.querySelector('.go').textContent = tx('updNow');
    d.querySelector('.later').onclick = () => {
      try { localStorage.setItem(KEY, JSON.stringify({ v: ver, t: Date.now() })); } catch { /* yok say */ }
      d.remove();
    };
    d.querySelector('.go').onclick = () => { d.remove(); update(); };
    document.body.appendChild(d);
  }

  async function check() {
    let info;
    try { info = await U.getAppUpdateInfo(); } catch { return; }
    if (!info) return;
    const cur = info.currentVersionName, ver = info.availableVersionName || String(info.availableVersionCode || '');
    // Android: updateAvailability 2 = güncelleme var; iOS: App Store sürümü daha yeni mi
    const avail = IOS ? (ver && newer(ver, cur)) : info.updateAvailability === 2;
    if (!avail) return;
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && s.v === ver && Date.now() - s.t < DAY) return;
    } catch { /* yok say */ }
    const update = async () => {
      if (!IOS && info.immediateUpdateAllowed) {
        try { await U.performImmediateUpdate(); return; } catch { /* mağazaya düş */ }
      }
      store();
    };
    show(ver || '', update);
  }

  setTimeout(check, 3000);
  // uzun süre arka planda kaldıysa tekrar bak
  let last = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && Date.now() - last > 6 * 3600e3) { last = Date.now(); check(); }
  });
})();
