// Günlük yağış bildirimi: günde iki kez — sabah 07:30'da o günün, akşam 20:00'de ertesi günün yağmur/kar planı.
// Ayrıca (1.2.2): hava uyarısı (fırtına, kuvvetli rüzgar/yağış, sis, don) ve "yağmur başlıyor" bildirimi.
//   Uyarı: olay sabah 09:00'dan önceyse akşam 20:00 bildiriminin içinde, değilse başlamadan 2 saat önce.
//   Yağmur başlıyor: kuru saatten sonra ilk yağışlı saatten 45 dk önce (07:00–22:00 arası).
// Bildirimler cihazda, uygulamadaki tahmin verisinden hazırlanıp önceden kurulur (sunucu yok, konum hiçbir yere gönderilmez).
// Uygulama her açıldığında ve yeni tahmin geldiğinde önümüzdeki günlerin bildirimleri güncellenir.
// Sadece Android/iOS uygulamasında çalışır.
(function () {
  const Cap = window.Capacitor;
  const LN = Cap && Cap.isNativePlatform && Cap.isNativePlatform() && Cap.Plugins && Cap.Plugins.LocalNotifications;
  const KEY_ON = 'wx_notify', KEY_LOC = 'wx_loc', HOUR = 7, MIN = 30, EVE = 20, BASE_ID = 7300, DAYS_AHEAD = 4, ALERT_DAYS = 3;
  const MINE = (n) => n.id >= BASE_ID && n.id < BASE_ID + 40;
  const plain = (t) => String(t).replace(/<[^>]+>/g, '');
  const isOn = () => localStorage.getItem(KEY_ON) !== '0';
  window.WX_NOTIFY = { native: !!LN, isOn, setOn: () => {}, refresh: () => {} };
  if (!LN) return;

  let lastKey = '', busy = false, asked = false;

  function savedLoc() {
    if (typeof me !== 'undefined' && me) return me;
    try { const l = JSON.parse(localStorage.getItem(KEY_LOC) || 'null'); return l && isFinite(l.lat) && isFinite(l.lon) ? l : null; } catch { return null; }
  }
  const pad = (n) => String(n).padStart(2, '0');

  async function at(d, h, loc) {
    const ms = msOf(d * 24 + h), k = Math.round(hIdx(ms));
    if (!meta || k < 0 || k >= meta.hours) return null;
    // önbelleğe koymadan oku ve aralarda ana iş parçacığını boşalt (telefonda donma/kapanma olmasın)
    const g = await peekHour(k);
    await new Promise((r) => setTimeout(r, 120));
    return g ? sampleAt(g, loc.lat, loc.lon) : null;
  }
  // Bir günün 3 saatlik örnekleri (00–21)
  async function daySamples(d, loc) {
    const all = [];
    for (let h = 0; h <= 21; h += 3) {
      const v = await at(d, h, loc);
      if (!v) return null;
      all.push({ h, v });
    }
    return all;
  }
  // Bir günün planı: 06–24 arası 3 saatlik örnekler (+ varsa günün uyarısı)
  async function dayPlan(d, loc, all, tmrw) {
    const T = (k) => tx(tmrw ? k + 'T' : k);
    const samples = all.filter((s) => s.h >= 6);
    const wet = samples.filter((s) => s.v[0] >= 0.2);
    const tmin = Math.round(Math.min(...samples.map((s) => s.v[5]))), tmax = Math.round(Math.max(...samples.map((s) => s.v[5])));
    const temps = `${tmin}° / ${tmax}°`;
    const who = whoOf(loc);
    const al = all[0].v.length > 11 ? dayAlert(samples, 3) : null, extra = al ? ' ' + al.ic + ' ' + plain(al.text) : '';
    if (!wet.length) {
      const cloud = samples.reduce((a, s) => a + s.v[2], 0) / samples.length;
      const ic = cloud < 0.25 ? '☀️' : cloud < 0.6 ? '⛅' : '☁️';
      return { title: `${ic} ${who}${T('nDry')}`, body: `${tx(cloud < 0.25 ? 'nSky0' : cloud < 0.6 ? 'nSky1' : 'nSky2')} ${tx('nTemp', { t: temps })}${extra}` };
    }
    const snow = wet.filter((s) => s.v[1] > 0.5).length >= wet.length / 2;
    const total = wet.reduce((a, s) => a + s.v[0] * 3, 0);
    const from = wet[0].h, to = Math.min(24, wet[wet.length - 1].h + 3);
    const amount = total < 1 ? tx('nLight') : tx('nTotal', { n: Math.round(total) });
    const strong = Math.max(...wet.map((s) => s.v[0])) >= (snow ? 1.5 : 4);
    return {
      title: `${snow ? '❄️' : '🌧️'} ${who}${T(snow ? 'nSnow' : 'nRain')}`,
      body: `${tx(snow ? 'nSnowBody' : 'nRainBody', { a: pad(from) + ':00', b: pad(to % 24) + ':00', s: strong ? tx('nStrong') : '', m: amount })} ${tx('nTemp', { t: temps })}${extra}`,
    };
  }
  const whoOf = (loc) => (loc.name ? loc.name + (LANG === 'zh' ? '：' : ': ') : '');
  const atTime = (d, h, m = 0) => { const t = new Date(day0()); t.setDate(t.getDate() + d); t.setHours(h, m, 0, 0); return t; };

  // Günün uyarısı ve yağmur başlangıcı → zamanlanmış bildirimler
  async function dayAlerts(d, loc, all) {
    const out = [], who = whoOf(loc);
    if (all[0].v.length <= 11) return out;              // eski veri: ek alan yok
    const al = dayAlert(d ? all : all.filter((s) => s.h >= new Date().getHours() - 2), 3);
    let alertAt = null;
    if (al) {
      const early = al.a < 9;
      alertAt = early ? atTime(d - 1, 21) : atTime(d, Math.max(7, al.a - 2));
      const body = plain(al.text);
      // sabah erken olay: uyarı zaten akşam 20:00 bildiriminin içinde ("yarın ..."), ayrıca gönderilmez
      if (!(early && d > 0)) out.push({ id: BASE_ID + 20 + d, title: `${al.ic} ${tx('nAlertT', { w: who })}`, body: early ? tx('nTomorrow', { s: body }) : body,
        schedule: { at: alertAt, allowWhileIdle: true }, channelId: 'uyari' });
    }
    // yağmur başlangıcı: 3 saatlik örneklerde kurudan yağışa geçiş → saatlik olarak kesin saat
    for (let n = 1; n < all.length; n++) {
      if (!(all[n].v[0] >= 0.3 && all[n - 1].v[0] < 0.1)) continue;
      let start = all[n].h;
      for (let h = all[n - 1].h + 1; h < all[n].h; h++) { const v = await at(d, h, loc); if (v && v[0] >= 0.3) { start = h; break; } }
      if (start < 7 || start > 22) continue;
      const when = atTime(d, start, 0); when.setMinutes(-45);
      if (when.getTime() < Date.now() + 60000) continue;           // geçmiş (bugün daha önce başlamış)
      if (alertAt && Math.abs(when - alertAt) < 90 * 60000) break;   // aynı olay için iki bildirim olmasın
      const snow = all[n].v[1] > 0.5;
      out.push({ id: BASE_ID + 30 + d, title: `${snow ? '🌨️' : '☂️'} ${tx(snow ? 'nSnowStartT' : 'nRainStartT', { w: who })}`,
        body: tx(snow ? 'nSnowStart' : 'nRainStart', { t: pad(start) + ':00' }), schedule: { at: when, allowWhileIdle: true }, channelId: 'uyari' });
      break;
    }
    return out;
  }

  async function schedule(force) {
    if (busy || !isOn() || typeof meta === 'undefined' || !meta) return;
    const loc = savedLoc();
    if (!loc) return;
    const key = meta.path + '|' + loc.lat.toFixed(2) + ',' + loc.lon.toFixed(2) + '|' + new Date().toDateString();
    if (!force && key === lastKey) return;
    // önceki deneme yarıda kaldıysa (uygulama kapandıysa) 30 dk tekrar deneme: kapanma döngüsü olmasın
    const TRY = 'wx_notify_try', t0 = +localStorage.getItem(TRY) || 0;
    if (!force && Date.now() - t0 < 30 * 60000) return;
    localStorage.setItem(TRY, String(Date.now()));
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
      try { await LN.createChannel({ id: 'gunluk', name: tx('chName'), description: tx('chDesc'), importance: 3 }); } catch {}
      try { await LN.createChannel({ id: 'uyari', name: tx('chAlert'), description: tx('chAlertD'), importance: 4 }); } catch {}
      const pending = await LN.getPending();
      const old = (pending.notifications || []).filter(MINE).map((n) => ({ id: n.id }));
      if (old.length) await LN.cancel({ notifications: old });
      const list = [], soon = Date.now() + 60000;
      for (let d = 0; d < DAYS_AHEAD; d++) {
        const all = await daySamples(d, loc);
        if (!all) break;
        const when = atTime(d, HOUR, MIN);
        if (when.getTime() >= soon) {
          const p = await dayPlan(d, loc, all);
          list.push({ id: BASE_ID + d, title: p.title, body: p.body, schedule: { at: when, allowWhileIdle: true }, channelId: 'gunluk' });
        }
        // akşam bildirimi: bir önceki akşam 20:00'de bu günün planı ("yarın ...")
        const eve = atTime(d - 1, EVE);
        if (d > 0 && eve.getTime() >= soon) {
          const p = await dayPlan(d, loc, all, true);
          list.push({ id: BASE_ID + 10 + d, title: p.title, body: p.body, schedule: { at: eve, allowWhileIdle: true }, channelId: 'gunluk' });
        }
        if (d < ALERT_DAYS) for (const n of await dayAlerts(d, loc, all)) if (n.schedule.at.getTime() >= soon) list.push(n);
      }
      // 07:30 / 20:00 civarı yeterli; özel alarm izni istenmez
      for (const n of list) Object.assign(n, { isExactNotification: false, smallIcon: 'ic_stat_cloud', iconColor: '#2F7CF6', autoCancel: true });
      if (list.length) await LN.schedule({ notifications: list });
      lastKey = key;
    } catch (e) {
      console.warn('Bildirim kurulamadı: ' + ((e && e.message) || e));
    } finally { busy = false; localStorage.removeItem(TRY); }   // yalnız uygulama yarıda kapanırsa işaret kalır
  }

  async function setOn(on) {
    localStorage.setItem(KEY_ON, on ? '1' : '0');
    if (on) { asked = false; await schedule(true); }
    else {
      try {
        const pending = await LN.getPending();
        const old = (pending.notifications || []).filter(MINE).map((n) => ({ id: n.id }));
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

  // Girişte izin (1.2.5): konum izni cevaplanınca bildirim izni de hemen sorulur (iki pencere üst üste binmez)
  (async () => {
    if (!isOn()) return;
    for (let i = 0; i < 120 && !window.WX_LOC_DONE; i++) await new Promise((r) => setTimeout(r, 500));
    try {
      const p = await LN.checkPermissions();
      if ((p.display === 'prompt' || p.display === 'prompt-with-rationale') && !asked) {
        asked = true;
        const q = await LN.requestPermissions();
        if (q.display === 'granted') schedule(true);
      }
    } catch {}
  })();
})();
