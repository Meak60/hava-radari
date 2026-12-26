// Hava Durumu Radarı
//  • Güncel: gerçek gözlem — EUMETSAT MTG uydu bulutları + RainViewer yağış radarı (son 2 saat)
//  • Bugün … 3 gün sonrası: NOAA GFS tahmini (gfs-pipeline ile hazırlanan dosyalar) — dokulu ve rüzgarla kayan bulut + yağış (yağmur mavi, kar pembe)
//  • Rüzgar akış çizgileri, şehir sıcaklıkları, dokunulan nokta için saatlik tahmin
const $ = (id) => document.getElementById(id);
const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Istanbul';
const DAYS = 4;
const STEP = 5;          // tahmin kaydırıcısı adımı (dakika)
const MAXM = 1435;       // 23:55

// ═══════════════ HARİTA ═══════════════
const map = L.map('map', { zoomControl: false, worldCopyJump: true, minZoom: 2, maxZoom: 11 })
  .setView([39.2, 35.2], 6);
map.createPane('labels').style.zIndex = 640;
map.getPane('labels').style.pointerEvents = 'none';
map.attributionControl.addAttribution('Tahmin: NOAA GFS · © ECMWF (CC BY 4.0) · DWD ICON-EU');

// Altlık harita. Varsayılan: NASA GIBS (ücretsiz, anahtarsız, ticari kullanım serbest — NASA'nın
// ürünü desteklediği izlenimi verilmeden). config.js'te Esri anahtarı varsa daha ayrıntılı Esri görüntüsü kullanılır.
const GIBS = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/';
const ESRI_KEY = window.WX_ESRI_KEY || '';
const ESRI = 'https://ibasemaps-api.arcgis.com/arcgis/rest/services/';
const BASES = ESRI_KEY ? [
  { name: tx('sat'), layer: L.tileLayer(ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}?token=' + ESRI_KEY, { maxNativeZoom: 17, attribution: '© Esri' }), labels: true },
  { name: tx('night'), layer: L.tileLayer(GIBS + 'VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png', { maxNativeZoom: 8, attribution: '© NASA GIBS' }), labels: true },
] : [
  { name: tx('sat'), layer: L.tileLayer(GIBS + 'BlueMarble_ShadedRelief_Bathymetry/default/2004-08-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg', { maxNativeZoom: 8, attribution: '© NASA GIBS (ESDIS)' }), labels: false },
  { name: tx('night'), layer: L.tileLayer(GIBS + 'VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png', { maxNativeZoom: 8, attribution: '© NASA GIBS (ESDIS)' }), labels: false },
];
const labelLayer = L.tileLayer(ESRI + 'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}?token=' + ESRI_KEY,
  { pane: 'labels', maxNativeZoom: 13, opacity: 0.9 });
// Altlık modu: 'auto' (gündüz uydu → gün batımında yavaşça gece haritası), 0 = hep uydu, 1 = hep gece.
// Otomatikte geçiş Güneş'in ufka göre yüksekliğine bağlı: +6°'de tamamen gündüz, −6°'de (sivil alacakaranlık sonu) tamamen gece.
let baseIdx = 0;
let baseMode = (() => { try { const v = localStorage.getItem('wx_base'); return v === '0' ? 0 : v === '1' ? 1 : 'auto'; } catch { return 'auto'; } })();
let nightK = -1;                         // gece haritasının oranı (0 = gündüz … 1 = gece)
function setNight(k) {
  k = Math.round(Math.max(0, Math.min(1, k)) * 50) / 50;
  if (k === nightK) return;
  nightK = k;
  const dayL = BASES[0].layer, nightL = BASES[1].layer;
  if (k < 1) { if (!map.hasLayer(dayL)) dayL.addTo(map); dayL.bringToBack(); } else if (map.hasLayer(dayL)) map.removeLayer(dayL);
  if (k > 0) { if (!map.hasLayer(nightL)) nightL.addTo(map); nightL.setOpacity(k); } else if (map.hasLayer(nightL)) map.removeLayer(nightL);
  baseIdx = k >= 0.5 ? 1 : 0;
  const lab = BASES[baseIdx].labels;
  if (lab) labelLayer.addTo(map); else map.removeLayer(labelLayer);
  if (borderLayer) { if (lab) map.removeLayer(borderLayer); else borderLayer.addTo(map); }
}
// Güneşin ufuktan yüksekliği (derece). Yaklaşık formül; birkaç dakikalık hassasiyet yeter.
function sunElev(lat, lon, ms) {
  const rad = Math.PI / 180, n = ms / 864e5 - 10957.5;
  const g = (357.529 + 0.98560028 * n) * rad, q = 280.459 + 0.98564736 * n;
  const Lm = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad, e = (23.439 - 4e-7 * n) * rad;
  const dec = Math.asin(Math.sin(e) * Math.sin(Lm));
  const ra = Math.atan2(Math.cos(e) * Math.sin(Lm), Math.cos(Lm));
  const ha = (280.46061837 + 360.98564736629 * n + lon) * rad - ra;
  return Math.asin(Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(ha)) / rad;
}
const darkOf = (el) => Math.max(0, Math.min(1, (6 - el) / 12));
// Yer: kullanıcının konumu, yoksa haritanın ortası.
// Harita seçili tahmin saatine göre (ileri bir saate kaydırınca o saatteki karanlık), paneller şu anki gerçek saate göre.
function sunPlace() { if (typeof me !== 'undefined' && me) return me; const c = map.getCenter(); return { lat: c.lat, lon: c.lng }; }
function updateNight() {
  const p = sunPlace();
  if (baseMode === 'auto') setNight(darkOf(sunElev(p.lat, p.lon, typeof msOf === 'function' ? msOf(curHours()) : Date.now())));
  else setNight(baseMode);
  const k = darkOf(sunElev(p.lat, p.lon, Date.now()));
  const mix = (a, b) => a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',');
  const rs = document.documentElement.style;
  rs.setProperty('--panel', `rgba(${mix([11, 58, 91], [13, 20, 31])},.94)`);
  rs.setProperty('--chip', `rgb(${mix([20, 80, 121], [31, 41, 55])})`);
  rs.setProperty('--muted', `rgb(${mix([165, 195, 217], [148, 163, 184])})`);
  rs.setProperty('--track', `rgb(${mix([44, 106, 150], [55, 65, 81])})`);
  document.documentElement.classList.toggle('night', k >= 0.5);
  const tc = document.querySelector('meta[name=theme-color]');
  if (tc) tc.content = `rgb(${mix([11, 58, 91], [13, 20, 31])})`;
}
if (!ESRI_KEY) map.removeControl(map.attributionControl);   // kaynaklar ve lisanslar Bilgi (ℹ️) ekranında

// Ülke sınırları: Natural Earth (kamu malı), uygulamanın içinde borders.json — dış servis yok.
map.createPane('borders').style.zIndex = 420;
map.getPane('borders').style.pointerEvents = 'none';
let borderLayer = null;
setNight(baseMode === 'auto' ? 0 : baseMode);   // ilk altlık (gerçek değer konum/saat gelince)
let PLACES = null, PL_C = [], PL_A = [];  // [ad, enlem, boylam, nüfus, ülke#, il#] — GeoNames, nüfusa göre sıralı
const esc = (t) => String(t).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const placeLabels = L.layerGroup().addTo(map);
let placeKey = '';
fetch('borders.json').then((r) => (r.ok ? r.json() : null)).then((d) => {
  if (!d) return;
  borderLayer = L.polyline(d, { pane: 'borders', renderer: L.canvas({ pane: 'borders' }), interactive: false,
    color: '#ffffff', weight: 1.1, opacity: 0.55, smoothFactor: 1.5 });
  if (!(BASES[baseIdx].labels)) borderLayer.addTo(map);
  map.attributionControl.addAttribution(tx('bordersAttr'));
}).catch(() => {});
$('layerBtn').onclick = () => {        // Otomatik → Uydu → Gece → Otomatik
  baseMode = baseMode === 'auto' ? 0 : baseMode === 0 ? 1 : 'auto';
  try { localStorage.setItem('wx_base', String(baseMode)); } catch { /* yok say */ }
  updateNight();
  toast(tx('mapToast', { n: baseMode === 'auto' ? tx('autoMap') : BASES[baseMode].name }), 1500);
};

function toast(msg, ms = 2500) {
  const t = $('toast'); t.textContent = msg; t.style.display = 'block';
  clearTimeout(toast._t); toast._t = setTimeout(() => (t.style.display = 'none'), ms);
}
function setStatus(msg) { const s = $('status'); s.textContent = msg || ''; s.style.display = msg ? 'block' : 'none'; }

// Katman düğmeleri
const show = { cloud: true, rain: true, wind: true, temp: true, storm: true };
[['tCloud', 'cloud'], ['tRain', 'rain'], ['tWind', 'wind'], ['tTemp', 'temp']].forEach(([id, k]) => {
  $(id).onclick = () => {
    show[k] = !show[k]; $(id).classList.toggle('on', show[k]);
    if (k === 'wind') wctx.clearRect(0, 0, wc.width, wc.height);
    render();
  };
});

// ═══════════════ ZAMAN ═══════════════
let day = 0;                    // 0..3
let mins = Math.floor((new Date().getHours() * 60 + new Date().getMinutes()) / STEP) * STEP;

const pad2 = (n) => String(n).padStart(2, '0');
const hhmm = (m) => pad2(Math.floor(m / 60)) + ':' + pad2(m % 60);
function dayDate(d) { const x = new Date(); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() + d); return x; }
const day0 = () => dayDate(0).getTime();
// tahmin dizilerindeki (bugün 00:00'dan itibaren 96 saat) kesirli konum
function curHours() {
  const h = day * 24 + mins / 60;
  return Math.max(0, Math.min(DAYS * 24 - 1, h));
}
const hourOf = () => Math.floor(curHours()) % 24;

// Gün sekmeleri
const TABS = Array.from({ length: DAYS }, (_, d) => ({
  k: d, label: d === 0 ? tx('today') : d === 1 ? tx('tomorrow') : dayDate(d).toLocaleDateString(LOCALE, { weekday: 'short' }),
}));
$('days').innerHTML = TABS.map((t) => `<button class="tab" data-k="${t.k}">${t.label}</button>`).join('');
$('days').querySelectorAll('.tab').forEach((b) => (b.onclick = () => selectTab(+b.dataset.k)));

function selectTab(k) {
  day = k;
  $('days').querySelectorAll('.tab').forEach((b) => b.classList.toggle('on', b.dataset.k === String(k)));
  if (!ticksBuilt) buildTicks();
  render();
  if (typeof prefetch === 'function') prefetch();
}

// Kaydırıcı ve saat cetveli
const THUMB = 22;
let sMax = MAXM, ticksBuilt = false;
const posCss = (v) => `calc(${THUMB / 2}px + (100% - ${THUMB}px) * ${sMax ? v / sMax : 0})`;
function buildTicks() {
  ticksBuilt = true;
  const s = $('slider');
  let html = '';
  sMax = MAXM; s.min = 0; s.max = MAXM; s.step = STEP;
  for (let m = 0; m <= MAXM; m += 15) {
    const maj = m % 60 === 0;
    html += `<i class="${maj ? 'maj' : 'min'}" style="left:${posCss(m)}"></i>`;
    if (maj) html += `<span data-v="${m / 60}" style="left:${posCss(m)}">${pad2(m / 60)}</span>`;
  }
  $('ticks').innerHTML = html;
}
$('slider').oninput = (e) => {
  mins = +e.target.value;
  render();
};
function shiftMins(dm) {
  let m = mins + dm;
  if (m < 0) { if (day > 0) { m += 1440; selectTab(day - 1); } else m = 0; }
  if (m > MAXM) { if (day < DAYS - 1) { m -= 1440; selectTab(day + 1); } else m = MAXM; }
  mins = Math.max(0, Math.min(MAXM, m));
  render();
}
// önceki / sonraki saat (tam saate oturur); zaman çubuğu parmakla sağa sola çekilir — otomatik oynatma yok
$('prevH').onclick = () => shiftMins(mins % 60 ? -(mins % 60) : -60);
$('nextH').onclick = () => shiftMins(60 - (mins % 60));

// ═══════════════ ANA ÇİZİM ═══════════════
let lastCardsKey = '';
function render() {
  const label = hhmm(mins), sv = mins;
  const sub = dayDate(day).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
  $('timeLbl').innerHTML = `${label}<small>${sub}</small>`;
  $('slider').value = sv;
  const bub = $('bubble'); bub.textContent = label; bub.style.left = posCss(sv);
  const onV = Math.floor(mins / 60);
  $('ticks').querySelectorAll('span').forEach((s) => s.classList.toggle('on', +s.dataset.v === onV));

  updateNight();
  buildField();
  drawForecast();
  updateCities();
  const ck = day + '|' + hourOf();
  if (ck !== lastCardsKey) { lastCardsKey = ck; renderHours(); } else updateNow();
}

// ═══════════════ TAHMİN VERİSİ (NOAA GFS → kendi dosyalarımız) ═══════════════
// gfs-pipeline/gfs_build.py her model çalıştırmasında (günde 4 kez) dünyanın tamamı için
// saat başına bir kayıpsız WebP üretir. Uygulama sadece ihtiyaç duyduğu saatleri indirir;
// istek sınırı yok, harita her yerde ve her yakınlaştırmada aynı anda dolu.
const DATA_URL = window.WX_DATA_URL || 'gfs/';
const GW = 720, GA = 361;            // A bölümü: 0.5° (bulut, yağış, kar); B bölümü: 1° (rüzgar, sıcaklık)
const GC = GA + 181;                 // C bölümü (format 3): 1° görüş, kar kalınlığı, CAPE; B'nin sağ yarısı: hamle, hissedilen, nem
const KEEP_HOURS = 26;   // günün 25 saati (saatlik şerit) + 1
let meta = null, lastMetaRetry = 0, REG = null;
const grids = new Map(), loading = new Map();

// Tahmin dosyaları telefonda saklanır (1.2.5): bir model çalıştırmasının dosyaları hiç değişmez,
// bu yüzden bir kez indirilen saat bir daha indirilmez → uygulama her açılışta saatlik tahmini hemen gösterir.
// Yeni çalıştırma gelince eskileri silinir.
const DATA_CACHE = 'wx-data-v1', META_KEY = 'wx_meta';
async function dataFetch(url) {
  let c = null;
  try { c = await caches.open(DATA_CACHE); const hit = await c.match(url); if (hit) return hit; } catch {}
  const r = await fetch(url);
  if (r.ok && c) c.put(url, r.clone()).catch(() => {});
  return r;
}
async function pruneData(path) {
  try { const c = await caches.open(DATA_CACHE); for (const q of await c.keys()) if (!q.url.includes(path)) await c.delete(q); } catch {}
}
async function loadMeta() {
  // açılışta: son bilinen çalıştırma hemen kullanılır (ağ beklenmez), ardından güncel liste kontrol edilir
  if (!meta) {
    try {
      const s = JSON.parse(localStorage.getItem(META_KEY) || 'null');
      if (s && s.m && s.m.path && s.m.t0 + s.m.hours * 3.6e6 > Date.now()) { meta = s.m; REG = s.reg || null; render(); lastCardsKey = ''; renderHours(); prefetch(); }
    } catch {}
  }
  try {
    const r = await fetch(DATA_URL + 'latest.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status);
    const m = await r.json();
    m.t0 = Date.parse(m.start);
    if (!meta || m.path !== meta.path) {
      meta = m; grids.clear(); loading.clear(); REG = null;
      // isteğe bağlı ince bölge verisi (ICON-EU); yoksa sadece küresel veri kullanılır
      try { const rr = await fetch(`${DATA_URL}${m.path}region.json`, { cache: 'no-cache' }); if (rr.ok) REG = await rr.json(); } catch {}
      try { localStorage.setItem(META_KEY, JSON.stringify({ m, reg: REG })); } catch {}
      pruneData(m.path);
    }
    if ($('status').textContent === tx('dataFail')) setStatus('');
    render();
    prefetch();
  } catch {
    if (!meta) setStatus(tx('dataFail'));
  }
}
// seçili anın gerçek zamanı ve veri dosyasındaki (kesirli) saat numarası
const msOf = (hours) => day0() + hours * 3.6e6;
const hIdx = (ms) => (ms - meta.t0) / 3.6e6;

let R_BLOCKS = 2;
async function loadRegion(path, h) {
  try {
    const r = await dataFetch(`${DATA_URL}${path}e${String(h).padStart(3, '0')}.webp`);
    if (!r.ok) return null;
    const bmp = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    if (bmp.width !== REG.ni || (bmp.height !== REG.nj * 2 && bmp.height !== REG.nj * 3)) return null;
    R_BLOCKS = bmp.height / REG.nj;
    const cv = document.createElement('canvas');
    cv.width = bmp.width; cv.height = bmp.height;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(bmp, 0, 0); bmp.close();   // çözülmüş görüntüyü hemen bırak (telefon belleği)
    const d = cx.getImageData(0, 0, cv.width, cv.height).data;
    cv.width = cv.height = 0;
    return d;
  } catch { return null; }
}
// Bir saatin dosyasını indirip çözer (önbelleğe koymaz)
async function decodeHour(path, h) {
  const r = await dataFetch(`${DATA_URL}${path}h${String(h).padStart(3, '0')}.webp`);
  if (!r.ok) throw new Error(r.status);
  const bmp = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  if (bmp.width !== GW || bmp.height < GA + 181) { bmp.close(); throw new Error('bad'); }   // beklenmeyen dosya → kullanma
  const cv = document.createElement('canvas');
  cv.width = bmp.width; cv.height = bmp.height;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(bmp, 0, 0); bmp.close();   // çözülmüş görüntüyü hemen bırak (telefon belleği)
  const d = cx.getImageData(0, 0, cv.width, cv.height).data;
  cv.width = cv.height = 0;               // tuvalin belleğini hemen bırak
  if (REG && h >= REG.first && h <= REG.last) d.reg = await loadRegion(path, h);
  return d;
}
function hourFailed(e) {
  // yeni model çalıştırması yayınlanınca eski klasör kalkar → güncel listeyi tekrar oku
  if (e && e.message === '404' && Date.now() - lastMetaRetry > 60000) { lastMetaRetry = Date.now(); loadMeta(); }
  return null;
}
// Bildirim hazırlığı gibi tek seferlik okumalar için: önbellekte varsa onu, yoksa indirip çözer ama SAKLAMAZ
// (1.2.3–1.2.4'te bildirimler 4 günün tüm saatlerini belleğe dolduruyor, telefonlarda uygulama kapanıyordu)
async function peekHour(h) {
  if (!meta || h < 0 || h >= meta.hours) return null;
  if (grids.has(h)) return grids.get(h);
  if (loading.has(h)) return loading.get(h);
  try { return await decodeHour(meta.path, h); } catch (e) { return hourFailed(e); }
}
function loadHour(h) {
  if (!meta || h < 0 || h >= meta.hours) return Promise.resolve(null);
  if (grids.has(h)) return Promise.resolve(grids.get(h));
  if (loading.has(h)) return loading.get(h);
  const path = meta.path;
  const job = (async () => {
    const d = await decodeHour(path, h);
    if (!meta || meta.path !== path) return null;
    grids.set(h, d);
    // bellek: en eski saatleri at (seçili saat ve komşuları hariç)
    if (grids.size > KEEP_HOURS) {
      const cur = Math.floor(hIdx(msOf(curHours())));
      for (const k of grids.keys()) {
        if (grids.size <= KEEP_HOURS) break;
        if (Math.abs(k - cur) > 2) grids.delete(k);
      }
    }
    onHourLoaded(h);
    return d;
  })().catch(hourFailed);
  loading.set(h, job);
  job.then(() => loading.delete(h));
  return job;
}

// Bir ızgaradan enlem/boylamda tüm değerler: [yağış mm/sa, kar oranı, bulut 0-1, u km/sa, v km/sa, sıcaklık °C]
// format 3 dosyalarda ayrıca: [6] hamle km/sa, [7] hissedilen °C, [8] nem %, [9] görüş m, [10] kar kalınlığı cm, [11] CAPE J/kg
function sampleAt(d, lat, lon) {
  lon = ((lon % 360) + 360) % 360;
  lat = Math.max(-90, Math.min(90, lat));
  const out = [0, 0, 0, 0, 0, 0];
  // A bölümü (0.5°)
  let y = (90 - lat) * 2, x = lon * 2;
  let i = Math.min(GA - 2, Math.floor(y)), j = Math.floor(x) % GW, j1 = (j + 1) % GW;
  let ty = y - i, tx = x - Math.floor(x);
  let w = [(1 - tx) * (1 - ty), tx * (1 - ty), (1 - tx) * ty, tx * ty];
  let q = [(i * GW + j) * 4, (i * GW + j1) * 4, ((i + 1) * GW + j) * 4, ((i + 1) * GW + j1) * 4];
  for (let k = 0; k < 4; k++) {
    const o = q[k], g = d[o + 1] / 50;
    out[0] += g * g * w[k];            // yağış
    out[1] += (d[o + 2] / 255) * w[k]; // kar oranı
    out[2] += (d[o] / 255) * w[k];     // bulut
  }
  // B bölümü (1°, 360 sütun, 181 satır, A'nın altında)
  y = 90 - lat; x = lon;
  i = Math.min(179, Math.floor(y)); j = Math.floor(x) % 360; j1 = (j + 1) % 360;
  ty = y - i; tx = x - Math.floor(x);
  w = [(1 - tx) * (1 - ty), tx * (1 - ty), (1 - tx) * ty, tx * ty];
  const r0 = GA + i, r1 = GA + i + 1;
  q = [(r0 * GW + j) * 4, (r0 * GW + j1) * 4, (r1 * GW + j) * 4, (r1 * GW + j1) * 4];
  for (let k = 0; k < 4; k++) {
    const o = q[k];
    out[3] += ((d[o] - 128) / 2) * 3.6 * w[k];
    out[4] += ((d[o + 1] - 128) / 2) * 3.6 * w[k];
    out[5] += (d[o + 2] / 2 - 60) * w[k];
  }
  if (d.length >= GW * (GC + 181) * 4) {        // format 3: ek alanlar (aynı 1° ağırlıklar)
    out.push(0, 0, 0, 0, 0, 0);
    const c0 = GC + i, c1 = GC + i + 1;
    const qc = [(c0 * GW + j) * 4, (c0 * GW + j1) * 4, (c1 * GW + j) * 4, (c1 * GW + j1) * 4];
    for (let k = 0; k < 4; k++) {
      const o = q[k] + 360 * 4, oc = qc[k], sn = d[oc + 1] / 16, ce = d[oc + 2] / 4;
      out[6] += (d[o] / 4) * 3.6 * w[k];
      out[7] += (d[o + 1] / 2 - 60) * w[k];
      out[8] += (d[o + 2] / 2.55) * w[k];
      out[9] += d[oc] * 100 * w[k];
      out[10] += sn * sn * w[k];
      out[11] += ce * ce * w[k];
    }
  }
  if (out.length > 11) out.push(hailGfs(out));
  if (d.reg) regionInto(d.reg, lat, lon > 180 ? lon - 360 : lon, out);
  return out;
}
// Bölge dosyası (ICON-EU, ≈7 km): içindeki noktalarda bulut, yağış, kar, rüzgar ve sıcaklık buradan;
// kenara yakın şeritte küresel veriyle yumuşak geçiş. Hissedilen sıcaklık aynı farkla kaydırılır.
function regionInto(R, lat, lon, out) {
  const y = (REG.la1 - lat) / REG.res, x = (lon - REG.lo0) / REG.res;
  if (y < 0 || x < 0 || y >= REG.nj - 1 || x >= REG.ni - 1) return;
  const edge = Math.min(y, x, REG.nj - 1 - y, REG.ni - 1 - x), a = Math.min(1, edge / 16);
  const i = Math.floor(y), j = Math.floor(x), ty = y - i, tx = x - j, NI = REG.ni, off = REG.nj * NI;
  const w = [(1 - tx) * (1 - ty), tx * (1 - ty), (1 - tx) * ty, tx * ty];
  const q = [(i * NI + j) * 4, (i * NI + j + 1) * 4, ((i + 1) * NI + j) * 4, ((i + 1) * NI + j + 1) * 4];
  const v = [0, 0, 0, 0, 0, 0];
  for (let k = 0; k < 4; k++) {
    const o = q[k], o2 = o + off * 4, g = R[o + 1] / 50;
    v[0] += g * g * w[k]; v[1] += (R[o + 2] / 255) * w[k]; v[2] += (R[o] / 255) * w[k];
    v[3] += ((R[o2 + 1] - 128) / 2) * 3.6 * w[k]; v[4] += ((R[o2 + 2] - 128) / 2) * 3.6 * w[k];
    v[5] += (R[o2] / 2 - 60) * w[k];
  }
  v[1] *= 1 - smooth(2, 4, v[5]);   // 4 °C üstünde kar işareti tek tük hatalı noktalardır → yağmur
  const dt = (v[5] - out[5]) * a;
  for (let k = 0; k < 6; k++) out[k] += (v[k] - out[k]) * a;
  if (out.length > 7) out[7] += dt;
  if (R.length >= off * 12 && out.length > 11) {   // 3. blok: dolu ihtimali (%) ve CAPE
    let hp = 0, ce = 0;
    for (let k = 0; k < 4; k++) { const o3 = q[k] + off * 8; hp += (R[o3] / 2.55) * w[k]; ce += R[o3 + 1] * 20 * w[k]; }
    out[11] += (ce - out[11]) * a;
    out[12] = hp * a + hailGfs(out) * (1 - a);
  }
}
// Dolu ihtimali (%): bölge dosyasında hazır (ICON-EU: CAPE + şimşek potansiyeli + donma seviyesi + yağış);
// dışarıda küresel veriden kaba tahmin (CAPE + yağış şiddeti)
const hailGfs = (v) => (v.length > 11 ? Math.min(70, 100 * smooth(500, 2500, v[11]) * smooth(0.5, 4, v[0]) * 0.7) : 0);
const hailP = (v) => (v.length > 12 ? v[12] : hailGfs(v));
// Fırtına (gök gürültülü sağanak) şiddeti 0..1: konvektif enerji (CAPE) ve yağış birlikte
const stormK = (v) => (v.length > 11 ? smooth(150, 1200, v[11]) * smooth(0.15, 1.2, v[0]) : 0);
const stormLvl = (v) => { const k = stormK(v); return k >= 0.55 ? 2 : k >= 0.2 ? 1 : 0; };
const wxOf = (v) => wxCode(v[0], v[1], v[2], v);
// Kesirli saatte değer (iki saat arası doğrusal); veri yoksa null
function sampleTime(hf, lat, lon) {
  const h0 = Math.floor(hf), f = hf - h0, a = grids.get(h0), b = grids.get(h0 + 1);
  if (!a && !b) return null;
  if (!a || !b || f < 0.01) return sampleAt(a || b, lat, lon);
  const x = sampleAt(a, lat, lon), y = sampleAt(b, lat, lon);
  return x.map((v, k) => v + (y[k] - v) * f);
}

// Seçili güne ait saatleri arka planda indir (önce seçili saat, sonra ona yakın olanlar)
let prefetchT;
function prefetch() {
  clearTimeout(prefetchT);
  prefetchT = setTimeout(async () => {
    if (!meta) return;
    const base = day * 24, cur = curHours();
    const list = Array.from({ length: 25 }, (_, k) => base + k)
      .sort((a, b) => Math.abs(a - cur) - Math.abs(b - cur))
      .map((hh) => Math.floor(hIdx(msOf(hh))))
      .filter((h, n, arr) => h >= 0 && h < meta.hours && arr.indexOf(h) === n && !grids.has(h));
    if (list.length) setStatus(tx('dataLoading'));
    for (let n = 0; n < list.length; n += 3) await Promise.all(list.slice(n, n + 3).map(loadHour));
    if ($('status').textContent === tx('dataLoading')) setStatus('');
  }, 150);
}
let cardsT;
function onHourLoaded(h) {
  const hf = hIdx(msOf(curHours()));
  if (h === Math.floor(hf) || h === Math.floor(hf) + 1) render();
  clearTimeout(cardsT);
  cardsT = setTimeout(() => { lastCardsKey = ''; renderHours(); updateCities(); }, 400);
}

// Ekrandaki alan için ızgara: ekran genişliğine göre 0.5°, 1°, 2°… aralıklı
let F = null;
function gridStep() {
  const b = map.getBounds(), span = Math.min(360, b.getEast() - b.getWest());
  // ekran bölge verisinin içindeyse daha ince ızgara (≈7 km'ye kadar)
  const c = map.getCenter(), inReg = REG && c.lat < REG.la1 && c.lat > REG.la1 - REG.nj * REG.res
    && c.lng > REG.lo0 && c.lng < REG.lo0 + REG.ni * REG.res;
  let d = inReg ? REG.res : 0.5;
  while (span / d > 240) d *= 2;
  return d;
}
function visibleRange(d) {
  const b = map.getBounds(), lim = Math.floor(85 / d);
  const R = {
    d,
    i0: Math.max(Math.floor(Math.max(b.getSouth(), -85) / d) - 1, -lim),
    i1: Math.min(Math.ceil(Math.min(b.getNorth(), 85) / d) + 1, lim),
    j0: Math.floor(b.getWest() / d) - 1,
    j1: Math.ceil(b.getEast() / d) + 1,
  };
  const n = Math.round(360 / d);
  if (R.j1 - R.j0 + 1 > n + 2) R.j1 = R.j0 + n + 1;
  return R;
}
function buildField() {
  F = null;
  if (!meta) return;
  const hf = hIdx(msOf(curHours())), h0 = Math.floor(hf);
  if (h0 < 0 || h0 >= meta.hours) return;
  if (!grids.has(h0) || (h0 + 1 < meta.hours && !grids.has(h0 + 1))) { loadHour(h0); loadHour(h0 + 1); }
  if (!grids.has(h0) && !grids.has(h0 + 1)) return;
  const R = visibleRange(gridStep()), rows = R.i1 - R.i0 + 1, cols = R.j1 - R.j0 + 1;
  // Her saatin alanı ekran için bir kez hesaplanıp saklanır; saatler arası sadece karıştırılır
  // (oynatırken her karede yeniden örnekleme yok → akıcı animasyon).
  const A = hourField(grids.get(h0) || grids.get(h0 + 1), h0, R, rows, cols);
  const B = hourField(grids.get(h0 + 1) || grids.get(h0), h0 + 1, R, rows, cols);
  const f = hf - h0, N = rows * cols, out = {};
  for (const k of ['P', 'SF', 'C', 'U', 'V', 'ST']) {
    const a = A[k], b = B[k], o = new Float32Array(N);
    for (let n = 0; n < N; n++) o[n] = a[n] + (b[n] - a[n]) * f;
    out[k] = o;
  }
  F = { ...R, rows, cols, ...out };
}
const fieldCache = new Map();
function hourField(g, h, R, rows, cols) {
  const key = `${meta.path}|${h}|${grids.get(h) === g ? 1 : 0}|${g && g.reg ? 1 : 0}|${R.d}|${R.i0}|${R.j0}|${rows}|${cols}`;
  if (fieldCache.has(key)) return fieldCache.get(key);
  const N = rows * cols, P = new Float32Array(N), SF = new Float32Array(N), C = new Float32Array(N);
  const U = new Float32Array(N), V = new Float32Array(N), ST = new Float32Array(N);
  // uzaktan bakarken hücre alanının ortalaması alınır → küçük kırıntılar yerine yumuşak yağış alanları
  const sub = Math.min(3, Math.round(R.d / 0.5)), off = [];
  for (let a = 0; a < sub; a++) for (let b = 0; b < sub; b++) off.push([(a - (sub - 1) / 2) * R.d / sub, (b - (sub - 1) / 2) * R.d / sub]);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const la = (R.i0 + r) * R.d, lo = (R.j0 + c) * R.d, n = r * cols + c;
    let v = sampleAt(g, la, lo);
    if (sub > 1) {
      v = v.map(() => 0);
      for (const [dy, dx] of off) { const w = sampleAt(g, la + dy, lo + dx); for (let k = 0; k < v.length; k++) v[k] += (w[k] || 0) / off.length; }
      v[0] *= 1.6;   // ortalama alınınca seyrelen yağış görünür kalsın
    }
    P[n] = v[0]; SF[n] = v[1]; C[n] = v[2]; U[n] = v[3]; V[n] = v[4]; ST[n] = stormK(v);
  }
  const out = { P, SF, C, U, V, ST };
  fieldCache.set(key, out);
  if (fieldCache.size > 8) fieldCache.delete(fieldCache.keys().next().value);
  return out;
}
// Hava durumu kodu (WMO benzeri) ve gündüz/gece — simgeler için
function wxCode(P, SF, C, v) {
  if (v && v.length > 11) {
    const st = stormLvl(v);
    if (st && SF <= 0.5) return st === 2 ? 96 : 95;   // gök gürültülü sağanak (yüksekte dolu olabilir)
    if (P < 0.1 && v[9] < 1000) return 45;           // sis
  }
  if (P >= 0.1) {
    if (SF > 0.5) return P < 0.5 ? 71 : P < 2 ? 73 : 75;
    return P < 0.5 ? 61 : P < 3 ? 63 : 65;
  }
  // gökyüzü sınıfları (okta'ya yakın): açık <%20, az bulutlu <%50, çok bulutlu <%90, kapalı ≥%90
  return C < 0.2 ? 0 : C < 0.5 ? 1 : C < 0.9 ? 2 : 3;
}
function isDay(lat, lon, ms) {
  const rad = Math.PI / 180, n = ms / 864e5 - 10957.5;
  const g = (357.529 + 0.98560028 * n) * rad, q = 280.459 + 0.98564736 * n;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const dec = Math.asin(Math.sin(23.439 * rad) * Math.sin(L));
  const ha = (((ms / 3.6e6) % 24 - 12) * 15 + lon) * rad;
  return Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(ha) > 0 ? 1 : 0;
}
// Rüzgar bileşenlerinden hız (km/sa) ve rüzgarın estiği yön (derece)
const windOf = (u, v) => [Math.hypot(u, v), (Math.atan2(-u, -v) * 180 / Math.PI + 360) % 360];

// enlem/boylam → çift doğrusal örnekleme ağırlıkları (tek hesap, tüm alanlar için)
function cellAt(lat, lon) {
  const fi = lat / F.d - F.i0, fj = lon / F.d - F.j0;
  const i = Math.floor(fi), j = Math.floor(fj);
  if (i < 0 || j < 0 || i >= F.rows - 1 || j >= F.cols - 1) return null;
  const tx = fj - j, ty = fi - i, n = i * F.cols + j;
  return [n, n + 1, n + F.cols, n + F.cols + 1, (1 - tx) * (1 - ty), tx * (1 - ty), (1 - tx) * ty, tx * ty];
}
const pick = (G, c) => G[c[0]] * c[4] + G[c[1]] * c[5] + G[c[2]] * c[6] + G[c[3]] * c[7];

// ═══════════════ DOKU (bulut ve yağış hücreleri için fraktal gürültü) ═══════════════
const NT = 256, NOISE = new Float32Array(NT * NT), NOISE2 = new Float32Array(NT * NT);
(function makeNoise() {
  let seed = 1337;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  function octaveInto(out, period, amp) {
    const g = NT / period, vals = Array.from({ length: g * g }, rnd);
    for (let y = 0; y < NT; y++) for (let x = 0; x < NT; x++) {
      const fx = x / period, fy = y / period, x0 = Math.floor(fx), y0 = Math.floor(fy);
      let tx = fx - x0, ty = fy - y0; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      const v = (a, b) => vals[((b % g) * g) + (a % g)];
      const top = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * tx;
      const bot = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * tx;
      out[y * NT + x] += (top + (bot - top) * ty) * amp;
    }
  }
  [[64, .5], [32, .25], [16, .13], [8, .07], [4, .04]].forEach(([p, a]) => octaveInto(NOISE, p, a));
  [[32, .5], [16, .3], [8, .15], [4, .08]].forEach(([p, a]) => octaveInto(NOISE2, p, a));
  for (const A of [NOISE, NOISE2]) {
    let lo = 1e9, hi = -1e9; for (const x of A) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
    for (let k = 0; k < A.length; k++) A[k] = (A[k] - lo) / (hi - lo);
  }
})();
function nz(A, x, y) {   // NT = 256: kenar sarması bit maskesiyle (hızlı)
  const xf = Math.floor(x), yf = Math.floor(y), tx = x - xf, ty = y - yf;
  const x0 = xf & 255, y0 = yf & 255, x1 = (x0 + 1) & 255, y1 = (y0 + 1) & 255;
  const a = A[(y0 << 8) + x0], b = A[(y0 << 8) + x1], c = A[(y1 << 8) + x0], d = A[(y1 << 8) + x1];
  return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ═══════════════ TAHMİN KATMANI (bulut + yağış) ═══════════════
const RAIN = [[0.08, [147, 214, 252, 170]], [0.5, [56, 189, 248, 205]], [2, [37, 99, 235, 228]],
              [6, [30, 58, 138, 242]], [15, [23, 37, 84, 252]]];
const SNOW = [[0.08, [251, 207, 232, 175]], [0.3, [244, 114, 182, 210]], [1, [219, 39, 119, 232]],
              [3, [157, 23, 77, 245]], [8, [131, 24, 67, 252]]];
const MIN_MM = 0.1;
function scale(stops, v) {
  if (v <= stops[0][0]) return stops[0][1];
  for (let i = 0; i < stops.length - 1; i++) {
    const [a, ca] = stops[i], [b, cb] = stops[i + 1];
    if (v < b) { const t = (v - a) / (b - a); return ca.map((x, k) => x + (cb[k] - x) * t); }
  }
  return stops[stops.length - 1][1];
}
const snowT = (sf) => smooth(0.4, 0.6, sf);
// renk tabloları (her piksel için dizi üretmemek için): indeks = √(mm/16)·255
const colorLUT = (stops) => { const T = new Float32Array(1024); for (let i = 0; i < 256; i++) { const c = scale(stops, (i / 255) ** 2 * 16); T.set(c, i * 4); } return T; };
const RL = colorLUT(RAIN), SL = colorLUT(SNOW);
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, (a[3] ?? 255) + ((b[3] ?? 255) - (a[3] ?? 255)) * t];

const RES = 3;      // düşük çözünürlükte çizilip yumuşakça büyütülür (hız)
const TX = 3;       // ekranda bir doku pikselinin boyu (px)
const pc = document.createElement('canvas');
pc.style.position = 'absolute';
map.getPanes().overlayPane.appendChild(pc);
map.on('zoomstart', () => (pc.style.visibility = 'hidden'));

let buf = null;
function drawForecast() {
  const size = map.getSize();
  L.DomUtil.setPosition(pc, map.containerPointToLayerPoint([0, 0]));
  const W = Math.ceil(size.x / RES), H = Math.ceil(size.y / RES);
  if (pc.width !== W || pc.height !== H) { pc.width = W; pc.height = H; pc.style.width = W * RES + 'px'; pc.style.height = H * RES + 'px'; }
  const ctx = pc.getContext('2d');
  if (!F || (!show.cloud && !show.rain)) { ctx.clearRect(0, 0, W, H); pc.style.visibility = 'visible'; return; }
  if (!buf || buf.n !== W * H) buf = { n: W * H, mm: new Float32Array(W * H), sf: new Float32Array(W * H), ca: new Float32Array(W * H), cl: new Float32Array(W * H), st: new Float32Array(W * H) };
  const { mm, sf, ca, cl, st } = buf;
  const lat = new Float64Array(H), lon = new Float64Array(W), coslat = new Float64Array(H);
  const my = new Float64Array(H);
  for (let y = 0; y < H; y++) {
    lat[y] = map.containerPointToLatLng([0, (y + 0.5) * RES]).lat;
    coslat[y] = Math.max(0.2, Math.cos((lat[y] * Math.PI) / 180));
    my[y] = Math.log(Math.tan(Math.PI / 4 + (lat[y] * Math.PI) / 360)) * 180 / Math.PI; // Mercator: doku her enlemde eşit oranlı
  }
  for (let x = 0; x < W; x++) lon[x] = map.containerPointToLatLng([(x + 0.5) * RES, 0]).lng;

  const ppd = 256 * 2 ** map.getZoom() / 360;   // ekran pikseli / boylam derecesi
  const tpd = ppd / TX, k = tpd / 111;           // derece → doku pikseli, km → doku pikseli
  // ızgara konumları satır/sütun başına bir kez hesaplanır (piksel başına nesne üretilmez → akıcı)
  const FP = F.P, FC = F.C, FS = F.SF, FU = F.U, FV = F.V, FST = F.ST, cols = F.cols;
  const cj = new Int32Array(W), ctx_ = new Float32Array(W);
  for (let x = 0; x < W; x++) { const fj = lon[x] / F.d - F.j0, j = Math.floor(fj); cj[x] = j < 0 || j >= cols - 1 ? -1 : j; ctx_[x] = fj - j; }
  const doRain = show.rain, doCloud = show.cloud, minP = MIN_MM * 0.3;
  mm.fill(0); ca.fill(0); st.fill(0);
  for (let y = 0; y < H; y++) {
    const fi = lat[y] / F.d - F.i0, i = Math.floor(fi);
    if (i < 0 || i >= F.rows - 1) continue;
    const ty = fi - i, row = i * cols;
    for (let x = 0; x < W; x++) {
    const j = cj[x];
    if (j < 0) continue;
    const tx = ctx_[x], n = y * W + x, a0 = row + j, a2 = a0 + cols;
    const w0 = (1 - tx) * (1 - ty), w1 = tx * (1 - ty), w2 = (1 - tx) * ty, w3 = tx * ty;
    const P = FP[a0] * w0 + FP[a0 + 1] * w1 + FP[a2] * w2 + FP[a2 + 1] * w3;
    const Cc = FC[a0] * w0 + FC[a0 + 1] * w1 + FC[a2] * w2 + FC[a2 + 1] * w3;
    // yağış: kenar çizgisi yok, yoğunlukla artan opaklık (yumuşak geçiş)
    if (doRain && P >= minP) { mm[n] = P; sf[n] = FS[a0] * w0 + FS[a0 + 1] * w1 + FS[a2] * w2 + FS[a2 + 1] * w3 || 0; }
    // Bulut (1.2.5): tahmindeki bulut oranını doğrudan gösteren sakin, yarı saydam örtü.
    // %25'in altı (açık/az bulutlu) çizilmez; hareketli doku ve iri kümeler yok → harita okunur kalır.
    if (!doCloud || !(Cc > 0.25)) continue;
    const bx = lon[x] * tpd, by = -my[y] * tpd;
    const nn = nz(NOISE, bx, by) * 0.6 + nz(NOISE2, 2 * bx, 2 * by) * 0.4;   // hafif yüzey dokusu (sabit)
    const cov = smooth(0.25, 1, Cc);
    ca[n] = cov * (0.08 + 0.22 * cov) * (0.85 + 0.3 * nn);   // en fazla ≈ %35 opak: harita ve yağış hep okunur
    cl[n] = 0.82 + 0.16 * nn;
    }
  }
  const img = ctx.createImageData(W, H), D = img.data;
  for (let n = 0, o = 0; n < W * H; n++, o += 4) {
    let r = 0, g = 0, b = 0, a = 0;
    if (ca[n] > 0) { const l = cl[n]; r = 238 * l; g = 241 * l; b = 246 * l; a = ca[n]; }
    if (mm[n] > 0) {
      const t = snowT(sf[n]), li = Math.min(255, Math.sqrt(mm[n] / 16) * 255 | 0) * 4;
      const pr = RL[li] + (SL[li] - RL[li]) * t, pg = RL[li + 1] + (SL[li + 1] - RL[li + 1]) * t, pb = RL[li + 2] + (SL[li + 2] - RL[li + 2]) * t;
      const pa = (RL[li + 3] + (SL[li + 3] - RL[li + 3]) * t) / 255 * smooth(MIN_MM * 0.3, 0.6, mm[n]);
      r = pr * pa + r * a * (1 - pa); g = pg * pa + g * a * (1 - pa); b = pb * pa + b * a * (1 - pa);
      a = pa + a * (1 - pa);
      if (a > 0) { r /= a; g /= a; b /= a; }
    }
    D[o] = r; D[o + 1] = g; D[o + 2] = b; D[o + 3] = a * 255;
  }
  ctx.putImageData(img, 0, 0);
  pc.style.visibility = 'visible';
}
map.on('moveend', () => render());

// ═══════════════ RÜZGAR AKIŞI ═══════════════
const wc = $('wind'), wctx = wc.getContext('2d');
let particles = [], windOn = true;
const dpr = 1;   // rüzgar çizgileri için yeterli; grafik yükü düşük kalır
const DENSITY = 2200, SPEED = 0.054;   // 30 kare/sn için; seyrek çizgiler (1.2.5: eskisinin ~1/3'ü)
function windAt(px, py) {
  if (!F) return null;
  const ll = map.containerPointToLatLng([px, py]), c = cellAt(ll.lat, ll.lng);
  if (!c) return null;
  const u = pick(F.U, c), v = pick(F.V, c);
  return Number.isNaN(u) || Number.isNaN(v) ? null : [u, v];
}
function sizeCanvas() {
  const s = map.getSize();
  wc.width = s.x * dpr; wc.height = s.y * dpr;
  wc.style.width = s.x + 'px'; wc.style.height = s.y + 'px';
  wctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
const TRAIL = 10;   // her parçacığın iz uzunluğu (nokta)
function spawn(p) {
  const s = map.getSize(); p.x = Math.random() * s.x; p.y = Math.random() * s.y; p.age = Math.floor(Math.random() * 100);
  p.tx = new Float32Array(TRAIL).fill(p.x); p.ty = new Float32Array(TRAIL).fill(p.y); p.k = 0; p.len = 0;
  return p;
}
function resetParticles() {
  sizeCanvas();
  const s = map.getSize();
  particles = Array.from({ length: Math.round((s.x * s.y) / DENSITY) }, () => spawn({}));
  wctx.clearRect(0, 0, s.x, s.y);
}
// İzler her karede baştan çizilir (tam ekran karartma yok → grafik yükü çok düşük).
// 4 parlaklık kademesi: kuyruk silik, uç belirgin. Görünürlük eskisinin %40'ı.
const TRAIL_ALPHA = [0.05, 0.1, 0.17, 0.26];
let lastFrame = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (!windOn || !F || !show.wind) return;
  if (now - lastFrame < 30) return;            // ~30 kare/sn yeterli, pil ve işlemci dostu
  lastFrame = now;
  const s = map.getSize();
  for (const p of particles) {
    const w = windAt(p.x, p.y);
    if (!w || p.age++ > 120) { spawn(p); continue; }
    const nx = p.x + w[0] * SPEED, ny = p.y - w[1] * SPEED;
    if (nx < 0 || ny < 0 || nx > s.x || ny > s.y) { spawn(p); continue; }
    p.x = nx; p.y = ny; p.k = (p.k + 1) % TRAIL; p.tx[p.k] = nx; p.ty[p.k] = ny; if (p.len < TRAIL - 1) p.len++;
  }
  wctx.clearRect(0, 0, s.x, s.y);
  wctx.lineWidth = 1.3; wctx.lineCap = 'round';
  const per = (TRAIL - 1) / TRAIL_ALPHA.length;
  for (let g = 0; g < TRAIL_ALPHA.length; g++) {
    wctx.strokeStyle = `rgba(235,240,246,${TRAIL_ALPHA[g]})`;
    wctx.beginPath();
    for (const p of particles) {
      // g. kademe: izin eski→yeni sırasındaki parçaları
      for (let q = Math.floor(g * per); q < Math.floor((g + 1) * per); q++) {
        const back = TRAIL - 1 - q;            // uçtan geriye kaç adım
        if (back > p.len || back < 1) continue;
        const i1 = (p.k - back + TRAIL) % TRAIL, i2 = (i1 + 1) % TRAIL;
        wctx.moveTo(p.tx[i1], p.ty[i1]); wctx.lineTo(p.tx[i2], p.ty[i2]);
      }
    }
    wctx.stroke();
  }
}
map.on('movestart zoomstart', () => { windOn = false; wctx.clearRect(0, 0, wc.width, wc.height); });
map.on('moveend zoomend', () => { windOn = true; resetParticles(); });
window.addEventListener('resize', () => { resetParticles(); render(); });
requestAnimationFrame(frame);

// ═══════════════ HAVA KODLARI ═══════════════
const WMO = {
  0: ['☀️', 'w0'], 1: ['🌤️', 'w1'], 2: ['⛅', 'w2'], 3: ['☁️', 'w3'], 45: ['🌫️', 'w45'], 48: ['🌫️', 'w48'],
  51: ['🌦️', 'w51'], 53: ['🌦️', 'w51'], 55: ['🌦️', 'w55'], 56: ['🌧️', 'w56'], 57: ['🌧️', 'w56'],
  61: ['🌧️', 'w61'], 63: ['🌧️', 'w63'], 65: ['🌧️', 'w65'], 66: ['🌧️', 'w66'], 67: ['🌧️', 'w66'],
  71: ['🌨️', 'w71'], 73: ['🌨️', 'w73'], 75: ['❄️', 'w75'], 77: ['🌨️', 'w77'],
  80: ['🌦️', 'w80'], 81: ['🌧️', 'w80'], 82: ['⛈️', 'w82'], 85: ['🌨️', 'w85'], 86: ['❄️', 'w85'],
  95: ['⛈️', 'w95'], 96: ['⛈️', 'w96'], 99: ['⛈️', 'w96'],
};
const wmo = (c, isDay = 1) => {
  if (!isDay && (c === 0 || c === 1)) return ['🌙', tx(c ? 'w1' : 'w0')];
  if (!isDay && c === 2) return ['☁️', tx('w2')];
  const w = WMO[c];
  return w ? [w[0], tx(w[1])] : ['🌡️', ''];
};
const ARROWS = ['↓', '↙', '←', '↖', '↑', '↗', '→', '↘'];
const DIRS = tx('dirs');
const dirIdx = (deg) => Math.round((deg || 0) / 45) % 8;

// ═══════════════ ŞEHİR SICAKLIKLARI ═══════════════
// [ad, enlem, boylam, öncelik] — 0: uzaktan da görünür, 1: orta zoom, 2: yakın zoom
const CITIES = [
  ['İstanbul', 41.01, 28.98, 0], ['Ankara', 39.93, 32.86, 0], ['İzmir', 38.42, 27.14, 0], ['Antalya', 36.90, 30.70, 1],
  ['Bursa', 40.19, 29.06, 1], ['Adana', 37.00, 35.32, 1], ['Konya', 37.87, 32.48, 1], ['Gaziantep', 37.07, 37.38, 1],
  ['Diyarbakır', 37.91, 40.24, 1], ['Erzurum', 39.90, 41.27, 1], ['Van', 38.49, 43.38, 1], ['Trabzon', 41.00, 39.72, 1],
  ['Samsun', 41.29, 36.33, 1], ['Kayseri', 38.73, 35.49, 1], ['Sivas', 39.75, 37.02, 2], ['Malatya', 38.35, 38.31, 2],
  ['Eskişehir', 39.78, 30.52, 2], ['Zonguldak', 41.45, 31.79, 2], ['Kastamonu', 41.38, 33.78, 2], ['Edirne', 41.68, 26.56, 2],
  ['Çanakkale', 40.15, 26.41, 2], ['Muğla', 37.22, 28.36, 2], ['Mersin', 36.81, 34.64, 2], ['Hatay', 36.20, 36.16, 2],
  ['Kars', 40.60, 43.10, 2], ['Ordu', 40.98, 37.88, 2], ['Afyon', 38.76, 30.54, 2], ['Denizli', 37.78, 29.09, 2],
  ['Şanlıurfa', 37.16, 38.79, 2], ['Elazığ', 38.67, 39.22, 2],
  ['Atina', 37.98, 23.73, 0], ['Sofya', 42.70, 23.32, 0], ['Bükreş', 44.43, 26.10, 0], ['Tiflis', 41.72, 44.79, 0],
  ['Bakü', 40.41, 49.87, 0], ['Tahran', 35.69, 51.39, 0], ['Bağdat', 33.31, 44.36, 0], ['Kahire', 30.04, 31.24, 0],
  ['Roma', 41.90, 12.50, 0], ['Berlin', 52.52, 13.40, 0], ['Londra', 51.51, -0.13, 0], ['Paris', 48.86, 2.35, 0],
  ['Moskova', 55.76, 37.62, 0], ['Kiev', 50.45, 30.52, 0],
];
{ // yurt dışı şehir adları telefonun dilinde (Türkiye'deki şehirler kendi adıyla kalır)
  const FOREIGN = ['Atina', 'Sofya', 'Bükreş', 'Tiflis', 'Bakü', 'Tahran', 'Bağdat', 'Kahire', 'Roma', 'Berlin', 'Londra', 'Paris', 'Moskova', 'Kiev'];
  const tr = tx('cities');
  if (tr) for (const c of CITIES) { const k = FOREIGN.indexOf(c[0]); if (k >= 0) c[0] = tr[k]; }
}
const cityMarkers = CITIES.map(([name, la, lo]) => L.marker([la, lo], {
  icon: L.divIcon({ className: 'city', html: '', iconSize: [0, 0] }), interactive: false, keyboard: false, title: name,
}));
function updateCities() {
  const z = map.getZoom(), ms = msOf(Math.round(curHours())), g = meta && grids.get(Math.round(hIdx(ms)));
  CITIES.forEach((c, i) => {
    const m = cityMarkers[i];
    // şehir adları her zaman (altlık haritada yazı yok), sıcaklık ve simge "Şehir sıcaklıkları" açıkken
    const visible = c[3] === 0 ? true : c[3] === 1 ? z >= 5 : z >= 6.5;
    if (!visible) { if (map.hasLayer(m)) map.removeLayer(m); return; }
    let html = `<div class="nm"><small>${c[0]}</small></div>`;
    if (show.temp && g) {
      const v = sampleAt(g, c[1], c[2]), tmp = Math.round(v[5]);
      const cls = tmp <= 0 ? 't-cold' : tmp >= 25 ? 't-warm' : '';
      html = `<div class="${cls}"><b><span>${wmo(wxOf(v), isDay(c[1], c[2], ms))[0]}</span>${tmp}°</b><small>${c[0]}</small></div>`;
    }
    if (m._html !== html) { m._html = html; m.setIcon(L.divIcon({ className: 'city', iconSize: [0, 0], html })); }
    if (!map.hasLayer(m)) m.addTo(map);
  });
  updatePlaceLabels();
}
map.on('zoomend', updateCities);
map.on('moveend', updatePlaceLabels);

// Yakın zoomda ilçe/kasaba adları (GeoNames). Büyükten küçüğe, birbirine çok yakın olanlar atlanır.
function updatePlaceLabels() {
  const z = map.getZoom();
  if (!PLACES || BASES[baseIdx].labels || z < 7) { if (placeKey) { placeLabels.clearLayers(); placeKey = ''; } return; }
  const b = map.getBounds().pad(0.1), minPop = z >= 10 ? 0 : z >= 9 ? 8000 : z >= 8 ? 25000 : 80000;
  const key = z + ':' + b.toBBoxString();
  if (key === placeKey) return;
  placeKey = key;
  const taken = [], out = [];
  for (const c of CITIES) if (b.contains([c[1], c[2]])) taken.push(map.latLngToContainerPoint([c[1], c[2]]));
  for (const p of PLACES) {          // PLACES nüfusa göre sıralı
    if (p[3] < minPop) break;
    if (!b.contains([p[1], p[2]])) continue;
    const pt = map.latLngToContainerPoint([p[1], p[2]]);
    if (taken.some((q) => Math.abs(q.x - pt.x) < 70 && Math.abs(q.y - pt.y) < 30)) continue;
    taken.push(pt); out.push(p);
    if (out.length >= 60) break;
  }
  placeLabels.clearLayers();
  for (const p of out) {
    L.marker([p[1], p[2]], { interactive: false, keyboard: false,
      icon: L.divIcon({ className: 'city place', iconSize: [0, 0], html: `<div class="nm"><small>${esc(p[0])}</small></div>` }) })
      .addTo(placeLabels);
  }
}

// ═══════════════ NOKTA TAHMİNİ ═══════════════
let marker = null, point = null;
// Yer adı: dış servis yok. places.json (GeoNames, CC BY 4.0) varsa ondan, yoksa şehir listesinden en yakın yer.
fetch('places.json').then((r) => (r.ok ? r.json() : null)).then((d) => {
  if (!d) return;
  if (Array.isArray(d)) PLACES = d; else { PLACES = d.p; PL_C = d.c; PL_A = d.a; }
  updatePlaceLabels();
  if (point) placeName(point.lat, point.lon).then(showPlace);
}).catch(() => {});
function km(a, b, c, d) {
  const r = Math.PI / 180, x = (d - b) * r * Math.cos(((a + c) / 2) * r), y = (c - a) * r;
  return Math.hypot(x, y) * 6371;
}
let regionNames = null;
try { regionNames = new Intl.DisplayNames([LANG], { type: 'region' }); } catch {}
const countryName = (cc) => { try { return (regionNames && regionNames.of(cc)) || cc; } catch { return cc; } };
// Yer bilgisi: { name: ilçe/yer, admin: il, country } — dış servis yok, cihazdaki places.json'dan
async function placeName(lat, lon) {
  let best = '', bd = 1e9, near = null, nd = 1e9;
  for (const [n, la, lo] of CITIES) { const d = km(lat, lon, la, lo); if (d < 15 && d < bd) { bd = d; best = n; } }
  if (PLACES) {
    let wb = '', wd = 1e9;
    for (const r of PLACES) {
      if (Math.abs(r[1] - lat) > 1 || Math.abs(r[2] - lon) > 1.5) continue;
      const d0 = km(lat, lon, r[1], r[2]);
      if (d0 < nd) { nd = d0; near = r; }
      const d = d0 / (1 + Math.log10(1 + r[3] / 20000) * 0.4);   // büyük yerlere hafif öncelik
      if (d < wd) { wd = d; wb = r[0]; }
    }
    if (!best && wb && wd < 40) best = wb;
  }
  const info = { name: best, admin: '', country: '' };
  if (near && nd < 60) { info.admin = PL_A[near[5]] || ''; info.country = PL_C[near[4]] ? countryName(PL_C[near[4]]) : ''; }
  if (!best) {
    for (const [n, la, lo] of CITIES) { const d = km(lat, lon, la, lo); if (d < bd) { bd = d; best = n; } }
    info.name = bd < 60 ? tx('near', { n: best }) : '';
  }
  return info;
}
// Üst çubuk: "Türkiye · Tokat · Erbaa"
function showPlace(info) {
  if (!info) return;
  if (point) try { localStorage.setItem('wx_place', JSON.stringify({ lat: point.lat, lon: point.lon, info })); } catch {}
  const parts = [info.country, info.admin, info.name && info.name !== info.admin ? info.name : ''].filter(Boolean);
  $('stamp').textContent = parts.length ? parts.join(' · ') : (point ? `${point.lat.toFixed(2)}, ${point.lon.toFixed(2)}` : '');
  if (info.name || info.admin) $('fcPlace').textContent = info.name || info.admin;
}
function updateNow() {
  if (!point || !meta) return;
  const t = curHours(), ms = msOf(t), v = sampleTime(hIdx(ms), point.lat, point.lon) || ptSample(Math.round(hIdx(ms)));
  if (!v) { $('fcNow').textContent = tx('loading'); $('fcStats').innerHTML = ''; return; }
  const [sp, dir] = windOf(v[3], v[4]);
  $('fcNow').textContent = `${Math.round(v[5])}° ${wmo(wxOf(v), isDay(point.lat, point.lon, ms))[1]} · ` +
    `${ARROWS[dirIdx(dir)]} ${DIRS[dirIdx(dir)]} ${Math.round(sp)} ${tx('kmh')}`;
  renderStats(v);
}
// Dört kutu: hissedilen, rüzgar hamlesi, fırtına, (sis / kar kalınlığı / nem). Tehlikeli olan turuncu çerçeveli.
const fmtVis = (m) => (m < 1000 ? Math.round(m / 100) * 100 + ' m' : (m / 1000).toFixed(m < 5000 ? 1 : 0) + ' km');
function renderStats(v) {
  if (v.length < 12) { $('fcStats').innerHTML = ''; return; }
  const box = (k, val, warn) => `<div class="stat${warn ? ' warn' : ''}">${tx(k)}<b>${val}</b></div>`;
  const st = stormLvl(v), gust = Math.round(v[6]);
  let last;
  if (v[9] < 2000) last = box('sFog', fmtVis(v[9]), v[9] < 1000);
  else if (v[10] >= 2) last = box('sSnowD', Math.round(v[10]) + ' cm', v[10] >= 20);
  else last = box('sHum', '%' + Math.round(v[8]), false);
  $('fcStats').innerHTML = box('sFeels', Math.round(v[7]) + '°', v[7] <= -10 || v[7] >= 38) +
    box('sGust', `${gust} ${tx('kmh')}`, gust >= 50) +
    (hailP(v) >= 5 ? box('sHail', '%' + Math.round(hailP(v)), hailP(v) >= 25) : box('sStorm', tx(['stNo', 'stMid', 'stHigh'][st]), st > 0)) + last;
}
// Günün en önemli uyarısı (seçili gün; bugün için şimdiden sonrası). Öncelik: fırtına, rüzgar, kuvvetli yağış/kar, sis, don.
function dayAlert(samples, step = 1) {
  const kinds = [
    ['storm', '⛈️', (v) => stormLvl(v) > 0],
    ['gust', '💨', (v) => v[6] >= 60],
    ['heavy', '🌧️', (v) => (v[1] > 0.5 ? v[0] >= 1.5 : v[0] >= 4)],
    ['fog', '🌫️', (v) => v[9] < 1000],
    ['frost', '🧊', (v) => v[5] <= -2 && warmDay],
  ];
  // don uyarısı yalnız gündüz donun üstüne çıkan günlerde (sürekli donan yerlerde her gün uyarı olmasın)
  var warmDay = Math.max(...samples.map((x) => x.v[5])) >= 2;
  for (const [k, ic, test] of kinds) {
    const hit = samples.filter((x) => test(x.v));
    if (!hit.length) continue;
    const a = hit[0].h, b = hit[hit.length - 1].h + step;
    const vars = { a: pad2(a) + ':00', b: (b > 23 ? '24' : pad2(b)) + ':00' };
    if (k === 'storm') vars.x = hit.some((x) => stormLvl(x.v) === 2 || hailP(x.v) >= 25) ? tx('aHail') : '';
    if (k === 'gust') vars.n = Math.round(Math.max(...hit.map((x) => x.v[6])));
    if (k === 'heavy' && hit.filter((x) => x.v[1] > 0.5).length > hit.length / 2) vars.snow = 1;
    if (k === 'fog') vars.n = fmtVis(Math.min(...hit.map((x) => x.v[9])));
    if (k === 'frost') vars.n = Math.round(Math.min(...hit.map((x) => x.v[5])));
    const key = k === 'heavy' ? (vars.snow ? 'aSnow' : 'aRain') : 'a' + k[0].toUpperCase() + k.slice(1);
    return { kind: k, ic, a, b, text: tx(key, vars) };
  }
  return null;
}
// Güneşin doğuş/batış saati (yerel saat, dakika) — gün içinde ufku (−0.833°) kestiği an
function sunTimes(lat, lon, d) {
  const t0 = dayDate(d).getTime(), el = (m) => sunElev(lat, lon, t0 + m * 6e4) + 0.833;
  let rise = null, set = null, prev = el(0);
  for (let m = 10; m <= 1440; m += 10) {
    const cur = el(m);
    if (prev < 0 && cur >= 0 && rise === null) rise = m - 10 + 10 * (-prev / (cur - prev));
    if (prev >= 0 && cur < 0 && set === null) set = m - 10 + 10 * (prev / (prev - cur));
    prev = cur;
  }
  return [rise, set];
}
// Ay evresi: yaş (gün) → simge ve aydınlık oranı
function moonOf(ms) {
  const P = 29.530588853, age = (((ms - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % P + P) % P;
  return { ic: ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'][Math.round(age / P * 8) % 8], ill: Math.round((1 - Math.cos(2 * Math.PI * age / P)) / 2 * 100) };
}
function renderSun() {
  if (!point) return;
  const [r, s] = sunTimes(point.lat, point.lon, day), mo = moonOf(dayDate(day).getTime() + 12 * 3.6e6);
  const hm = (m) => (m === null ? '—' : hhmm(Math.round(m) % 1440));
  $('fcSun').textContent = `🌅 ${hm(r)} · 🌇 ${hm(s)} · ${mo.ic} ${tx('moon')} %${mo.ill}`;
}
// Konumun saatlik değerleri küçük bir kayıtta saklanır: uygulama açılınca saatlik şerit veri dosyaları
// çözülmeden ANINDA görünür (1.2.5). Kayıt model çalıştırması ve konumla eşleşmezse kullanılmaz.
const PT_KEY = 'wx_pt';
let ptStore = null;
try { ptStore = JSON.parse(localStorage.getItem(PT_KEY) || 'null'); } catch {}
function ptSample(h) {
  const s = ptStore;
  if (!s || !meta || s.path !== meta.path || !point || Math.abs(s.lat - point.lat) > 0.02 || Math.abs(s.lon - point.lon) > 0.02) return null;
  return s.v[h] || null;
}
let ptSaveT;
function ptRemember(h, v) {
  if (!ptStore || ptStore.path !== meta.path || Math.abs(ptStore.lat - point.lat) > 0.02 || Math.abs(ptStore.lon - point.lon) > 0.02)
    ptStore = { path: meta.path, lat: point.lat, lon: point.lon, v: {} };
  if (ptStore.v[h]) return;
  ptStore.v[h] = Array.from(v, (x) => Math.round(x * 100) / 100);
  clearTimeout(ptSaveT); ptSaveT = setTimeout(() => { try { localStorage.setItem(PT_KEY, JSON.stringify(ptStore)); } catch {} }, 1500);
}
function renderHours() {
  if (!point) return;
  if (!meta) return;
  const start = day * 24, cur = hourOf();
  updateNow();
  const samples = [], nowH = day === 0 ? new Date().getHours() : 0;
  $('hours').innerHTML = Array.from({ length: 24 }, (_, i) => {
    const ms = msOf(start + i), hk = Math.round(hIdx(ms)), g = grids.get(hk);
    let v = g ? sampleAt(g, point.lat, point.lon) : ptSample(hk);
    if (!v) return `<div class="h${i === cur ? ' sel' : ''}" data-h="${i}"><div>${pad2(i)}:00</div><div class="ic">·</div><b>…</b></div>`;
    if (g) ptRemember(hk, v);
    const [sp, dir] = windOf(v[3], v[4]), x = v.length > 11;
    if (x && i >= nowH) samples.push({ h: i, v });
    const gusty = x && v[6] >= 40;
    return `<div class="h${i === cur ? ' sel' : ''}${x && stormLvl(v) ? ' storm' : ''}" data-h="${i}">
        <div>${pad2(i)}:00</div>
        <div class="ic">${wmo(wxOf(v), isDay(point.lat, point.lon, ms))[0]}</div>
        <b>${Math.round(v[5])}°</b>
        <div class="f">${x ? tx('feelsS', { t: Math.round(v[7]) }) : Math.round(v[2] * 100) + '% ☁'}</div>
        <div class="p">${v[0] >= 0.1 ? v[0].toFixed(1) + ' mm' : '&nbsp;'}</div>
        <div class="${gusty ? 'g' : 'wd'}">${gusty ? '💨 ' + Math.round(v[6]) : ARROWS[dirIdx(dir)] + ' ' + Math.round(sp)}</div>
      </div>`;
  }).join('');
  const al = samples.length ? dayAlert(samples) : null;
  $('fcAlert').innerHTML = al ? `<span>${al.ic}</span><span>${al.text}</span>` : '';
  $('fcAlert').classList.toggle('show', !!al);
  renderSun();
  if (window.WX_WIDGET) WX_WIDGET.refresh();
  $('hours').querySelectorAll('.h').forEach((el) => (el.onclick = () => {
    mins = +el.dataset.h * 60; render();
  }));
  const sel = $('hours').querySelector('.sel');
  if (sel) $('hours').scrollTo({ left: sel.offsetLeft - $('hours').clientWidth / 2 + sel.clientWidth / 2, behavior: 'smooth' });
}
async function forecast(lat, lon) {
  // tahmin yalnız cihazın konumu için: mavi nokta yeterli, iğne yok
  $('fc').classList.add('show');
  $('fcPlace').textContent = `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
  // aynı yerin adı kayıtlıysa hemen göster (ad sorgusu beklenmez)
  try {
    const c = JSON.parse(localStorage.getItem('wx_place') || 'null');
    if (c && Math.abs(c.lat - lat) < 0.02 && Math.abs(c.lon - lon) < 0.02) { point = { lat, lon }; showPlace(c.info); }
  } catch {}
  $('fcNow').textContent = tx('loading');
  $('hours').innerHTML = '';
  placeName(lat, lon).then(showPlace);
  point = { lat, lon };
  lastCardsKey = '';
  renderHours();
  prefetch();
}
// Alt panel: haritaya dokununca / kaydırınca aşağı iner (yalnız saat çubuğu kalır).
// Gizliyken haritaya dokunmak o noktanın tahminini açar; tutamağa dokunmak ya da yukarı/aşağı kaydırmak da açar/kapatır.
const sheet = $('sheet');
const setMini = (on) => sheet.classList.toggle('mini', on);
$('grip').onclick = () => setMini(!sheet.classList.contains('mini'));
// Android geri tuşu (MainActivity çağırır): önce açık pencereyi kapat; kapatacak bir şey yoksa false döner
window.wxBack = () => {
  const cb = document.getElementById('camBox');
  if (cb && cb.style.display === 'block') { cb.querySelector('.camX').click(); return true; }
  if (!sheet.classList.contains('mini')) { setMini(true); return true; }
  return false;
};
// Haritaya dokunmak konumu DEĞİŞTİRMEZ (tahmin her zaman cihazın kendi konumu için): yalnız paneli açar/kapatır
map.on('click', () => setMini(!sheet.classList.contains('mini')));
map.on('dragstart', () => setMini(true));
{ // panel üzerinde parmakla yukarı/aşağı kaydırma (saat çubuğu ve saat kartları hariç)
  let y0 = null;
  sheet.addEventListener('touchstart', (e) => {
    y0 = e.target.closest('#slider, #hours') ? null : e.touches[0].clientY;
  }, { passive: true });
  sheet.addEventListener('touchend', (e) => {
    if (y0 == null) return;
    const dy = e.changedTouches[0].clientY - y0; y0 = null;
    if (dy > 30) setMini(true); else if (dy < -30) setMini(false);
  }, { passive: true });
}

let me = null, meDot = null, watchId = null;
function gotLocation(p) {
  const first = !me;
  me = { lat: p.coords.latitude, lon: p.coords.longitude };
  const ll = [me.lat, me.lon];
  if (meDot) meDot.setLatLng(ll);
  else meDot = L.marker(ll, { interactive: false, keyboard: false, zIndexOffset: 1000,
    icon: L.divIcon({ className: 'me', iconSize: [22, 22], html: '<i></i>' }) }).addTo(map);
  try { localStorage.setItem('wx_loc', JSON.stringify({ lat: +me.lat.toFixed(3), lon: +me.lon.toFixed(3) })); } catch {}
  window.WX_LOC_DONE = true;
  if (first) {
    // açılışta son bilinen konum zaten gösteriliyorsa ve çok yakınsa harita zıplamaz
    const near = point && km(point.lat, point.lon, me.lat, me.lon) < 3;
    if (!near) map.flyTo(ll, Math.max(map.getZoom(), 8));
    forecast(me.lat, me.lon);
  }
  // konum bulundu: izlemeyi bırak (pil); uygulamaya geri dönülünce bir kez yenilenir
  if (watchId !== null) { navigator.geolocation.clearWatch(watchId); watchId = null; }
}
// Konum sürekli izlenir: ilk konum gelince haritada gösterilir; izin sonradan verilse de konum gelince çalışır.
function locate(fromUser) {
  if (!navigator.geolocation) { $('stamp').textContent = tx('noLoc'); return; }
  if (!me && !point) $('stamp').textContent = tx('locating');
  if (watchId !== null) { if (fromUser) toast(tx('locWait'), 3500); return; }
  watchId = navigator.geolocation.watchPosition(gotLocation, (e) => {
    if (e.code !== 1) return;            // geçici hata/zaman aşımı: izlemeye devam
    navigator.geolocation.clearWatch(watchId); watchId = null;
    if (!me) $('stamp').textContent = tx('tapLoc');
    if (fromUser) toast(tx('locDenied'), 4000);
    window.WX_LOC_DONE = true;
  }, { enableHighAccuracy: true, maximumAge: 600000 });   // GPS dahil tüm kaynaklar (yalnız ağ konumu olmayan cihazlar için)
}
const goMe = () => { map.flyTo([me.lat, me.lon], Math.max(map.getZoom(), 8)); forecast(me.lat, me.lon); };
// uygulamaya geri dönülünce (ör. ayarlardan izin verildikten sonra) konumu tekrar dene
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (!me) return locate(false);
  navigator.geolocation.getCurrentPosition(gotLocation, () => {}, { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 });
});
$('stamp').onclick = () => (me ? goMe() : locate(true));
$('locBtn').onclick = () => (me ? goMe() : locate(true));

new ResizeObserver(() => document.documentElement.style.setProperty('--bh', $('sheet').offsetHeight + 'px')).observe($('sheet'), { box: 'border-box' });

// ═══════════════ HAKKINDA / LİSANSLAR / GİZLİLİK ═══════════════
function openUrl(u) { window.open(u, '_blank', 'noopener'); }
$('infoBtn').onclick = () => {
  $('consentBtn').style.display = window.WX_ADS && WX_ADS.privacyRequired ? '' : 'none';
  const N = window.WX_NOTIFY;
  $('notifyRow').style.display = N && N.native ? '' : 'none';
  if (N) $('notifyChk').checked = N.isOn();
  $('about').classList.add('show');
};
$('notifyChk').onchange = (e) => window.WX_NOTIFY && WX_NOTIFY.setOn(e.target.checked);
$('aboutClose').onclick = () => $('about').classList.remove('show');
$('about').onclick = (e) => { if (e.target.id === 'about') $('about').classList.remove('show'); };
$('privacyBtn').onclick = () => openUrl(window.WX_PRIVACY_URL || 'gizlilik.html');
$('consentBtn').onclick = () => window.WX_ADS && WX_ADS.showPrivacyOptions && WX_ADS.showPrivacyOptions();
$('appVer').textContent = tx('version', { v: window.WX_APP_VER });

// ═══════════════ BAŞLAT ═══════════════
// son bilinen konum hemen gösterilir (GPS beklenmez); GPS konumu gelince güncellenir
try {
  const l = JSON.parse(localStorage.getItem('wx_loc') || 'null');
  if (l && isFinite(l.lat) && isFinite(l.lon)) { map.setView([l.lat, l.lon], Math.max(map.getZoom(), 8)); forecast(l.lat, l.lon); }
} catch {}
resetParticles();
selectTab(0);
loadMeta();
locate(false);
setInterval(loadMeta, 15 * 60 * 1000);
setInterval(updateNight, 60 * 1000);      // alacakaranlıkta dakika dakika yavaş geçiş
map.on('moveend', () => { if (!me) updateNight(); });

// Telefon uygulaması (Capacitor) içinde dosyalar zaten cihazda; service worker sadece web sürümünde
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.Capacitor) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
