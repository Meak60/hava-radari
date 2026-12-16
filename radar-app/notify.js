// Günlük yağış bildirimi: her sabah 07:30'da bir kez, kayıtlı konum için o günün yağmur/kar planı.
// Bildirimler cihazda, uygulamadaki tahmin verisinden hazırlanıp önceden kurulur (sunucu yok, konum hiçbir yere gönderilmez).
// Uygulama her açıldığında ve yeni tahmin geldiğinde önümüzdeki günlerin bildirimleri güncellenir.
// Sadece Android/iOS uygulamasında çalışır.
(function () {
  const Cap = window.Capacitor;
  const LN = Cap && Cap.isNativePlatform && Cap.isNativePlatform() && Cap.Plugins && Cap.Plugins.LocalNotifications;
  const KEY_ON = 'wx_notify', KEY_LOC = 'wx_loc', HOUR = 7, MIN = 30, BASE_ID = 7300, DAYS_AHEAD = 4;
  const isOn = () => localStorage.getItem(KEY_ON) !== '0';
  window.WX_NOTIFY = { native: !!LN, isOn, setOn: () => {}, refresh: () => {} };
  if (!LN) return;

  let lastKey = '', busy = false, asked = false;

  function savedLoc() {
    if (typeof me !== 'undefined' && me) return me;
    try { const l = JSON.parse(localStorage.getItem(KEY_LOC) || 'null'); return l && isFinite(l.lat) && isFinite(l.lon) ? l : null; } catch { return null; }
  }
  const pad = (n) => String(n).padStart(2, '0');

  // Bir günün planı: 06–24 arası 3 saatlik örnekler
  async function dayPlan(d, loc) {
    const samples = [];
    for (let h = 6; h <= 21; h += 3) {
      const ms = msOf(d * 24 + h), k = Math.round(hIdx(ms));
      if (!meta || k < 0 || k >= meta.hours) return null;
      const g = await loadHour(k);
      if (!g) return null;
      samples.push({ h, v: sampleAt(g, loc.lat, loc.lon) });
    }
    const wet = samples.filter((s) => s.v[0] >= 0.2);
    const tmin = Math.round(Math.min(...samples.map((s) => s.v[5]))), tmax = Math.round(Math.max(...samples.map((s) => s.v[5])));
    const temps = `${tmin}° / ${tmax}°`;
    if (!wet.length) {
      const cloud = samples.reduce((a, s) => a + s.v[2], 0) / samples.length;
      const sky = cloud < 0.25 ? 'açık' : cloud < 0.6 ? 'parçalı bulutlu' : 'bulutlu';
      const ic = cloud < 0.25 ? '☀️' : cloud < 0.6 ? '⛅' : '☁️';
      return { title: `${ic} ${loc.name ? loc.name + ': ' : ''}bugün yağış beklenmiyor`, body: `Hava ${sky}. Sıcaklık ${temps}.` };
    }
    const snow = wet.filter((s) => s.v[1] > 0.5).length >= wet.length / 2;
    const total = wet.reduce((a, s) => a + s.v[0] * 3, 0);
    const from = wet[0].h, to = Math.min(24, wet[wet.length - 1].h + 3);
    const kind = snow ? 'Kar' : 'Yağmur';
    const amount = total < 1 ? 'hafif' : `toplam ~${Math.round(total)} mm`;
    const strong = Math.max(...wet.map((s) => s.v[0])) >= (snow ? 1.5 : 4);
    return {
      title: `${snow ? '❄️' : '🌧️'} ${loc.name ? loc.name + ': ' : ''}bugün ${kind.toLowerCase()} var`,
      body: `${kind} ${pad(from)}:00–${pad(to % 24)}:00 arası${strong ? ', yer yer kuvvetli' : ''} (${amount}). Sıcaklık ${temps}.`,
    };
  }

  async function schedule(force) {
    if (busy || !isOn() || typeof meta === 'undefined' || !meta) return;
    const loc = savedLoc();
    if (!loc) return;
    const key = meta.path + '|' + loc.lat.toFixed(2) + ',' + loc.lon.toFixed(2) + '|' + new Date().toDateString();
    if (!force && key === lastKey) return;
    busy = true;
    try {
      let perm = await LN.checkPermissions();
      if (perm.display === 'prompt' || perm.display === 'prompt-with-rationale') {
        if (asked) return;
        asked = true;
        perm = await LN.requestPermissions();
      }
      if (perm.display !== 'granted') return;
      if (!loc.name && typeof placeName === 'function') {
        const info = await placeName(loc.lat, loc.lon);
        loc.name = (info && (info.name || info.admin)) || '';
      }
      try { await LN.createChannel({ id: 'gunluk', name: 'Günlük yağış', description: 'Her sabah günün yağmur/kar planı', importance: 3 }); } catch {}
      const pending = await LN.getPending();
      const old = (pending.notifications || []).filter((n) => n.id >= BASE_ID && n.id < BASE_ID + 10).map((n) => ({ id: n.id }));
      if (old.length) await LN.cancel({ notifications: old });
      const list = [];
      for (let d = 0; d < DAYS_AHEAD; d++) {
        const at = new Date(day0()); at.setDate(at.getDate() + d); at.setHours(HOUR, MIN, 0, 0);
        if (at.getTime() < Date.now() + 60000) continue;
        const p = await dayPlan(d, loc);
        if (!p) break;
        list.push({ id: BASE_ID + d, title: p.title, body: p.body, schedule: { at, allowWhileIdle: true }, isExactNotification: false,   // 07:30 civarı yeterli; özel alarm izni istenmez
          channelId: 'gunluk', smallIcon: 'ic_stat_cloud', iconColor: '#2F7CF6', autoCancel: true });
      }
      if (list.length) await LN.schedule({ notifications: list });
      lastKey = key;
    } catch (e) {
      console.warn('Bildirim kurulamadı: ' + ((e && e.message) || e));
    } finally { busy = false; }
  }

  async function setOn(on) {
    localStorage.setItem(KEY_ON, on ? '1' : '0');
    if (on) { asked = false; await schedule(true); }
    else {
      try {
        const pending = await LN.getPending();
        const old = (pending.notifications || []).filter((n) => n.id >= BASE_ID && n.id < BASE_ID + 10).map((n) => ({ id: n.id }));
        if (old.length) await LN.cancel({ notifications: old });
      } catch {}
    }
  }
  window.WX_NOTIFY = { native: true, isOn, setOn, refresh: () => schedule(false) };

  // konum bulununca kaydet (yalnız bu cihazda) ve bildirimleri kur; ilk izin isteği konumdan birkaç saniye sonra
  setInterval(() => {
    if (typeof me !== 'undefined' && me) {
      const s = JSON.stringify({ lat: +me.lat.toFixed(3), lon: +me.lon.toFixed(3) });
      if (localStorage.getItem(KEY_LOC) !== s) localStorage.setItem(KEY_LOC, s);
    }
    schedule(false);
  }, 5000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) schedule(false); });
})();
