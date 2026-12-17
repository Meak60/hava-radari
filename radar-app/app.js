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
map.attributionControl.addAttribution('Tahmin: NOAA GFS');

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
let baseIdx = 0;
function setBase(i) {
  map.removeLayer(BASES[baseIdx].layer);
  baseIdx = i;
  BASES[i].layer.addTo(map).bringToBack();
  if (BASES[i].labels) labelLayer.addTo(map); else map.removeLayer(labelLayer);
  if (borderLayer) { if (BASES[i].labels) map.removeLayer(borderLayer); else borderLayer.addTo(map); }
}
BASES[0].layer.addTo(map); if (BASES[0].labels) labelLayer.addTo(map);
if (!ESRI_KEY) map.removeControl(map.attributionControl);   // kaynaklar ve lisanslar Bilgi (ℹ️) ekranında

// Ülke sınırları: Natural Earth (kamu malı), uygulamanın içinde borders.json — dış servis yok.
map.createPane('borders').style.zIndex = 420;
map.getPane('borders').style.pointerEvents = 'none';
let borderLayer = null;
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
$('layerBtn').onclick = () => { setBase((baseIdx + 1) % BASES.length); toast(tx('mapToast', { n: BASES[baseIdx].name }), 1200); };

function toast(msg, ms = 2500) {
  const t = $('toast'); t.textContent = msg; t.style.display = 'block';
  clearTimeout(toast._t); toast._t = setTimeout(() => (t.style.display = 'none'), ms);
}
function setStatus(msg) { const s = $('status'); s.textContent = msg || ''; s.style.display = msg ? 'block' : 'none'; }

// Katman düğmeleri
const show = { cloud: true, rain: true, wind: true, temp: true };
[['tCloud', 'cloud'], ['tRain', 'rain'], ['tWind', 'wind'], ['tTemp', 'temp']].forEach(([id, k]) => {
  $(id).onclick = () => {
    show[k] = !show[k]; $(id).classList.toggle('on', show[k]);
    if (k === 'wind') wctx.clearRect(0, 0, wc.width, wc.height);
    render();
  };
});

// ═══════════════ ZAMAN ═══════════════
let mode = 'fc';                // 'obs' = Güncel (gerçek gözlem), 'fc' = tahmin
let day = 0;                    // 0..3
let mins = Math.floor((new Date().getHours() * 60 + new Date().getMinutes()) / STEP) * STEP;
let obsFrames = [], obsIdx = 0; // [{t(ms), path}]

const pad2 = (n) => String(n).padStart(2, '0');
const hhmm = (m) => pad2(Math.floor(m / 60)) + ':' + pad2(m % 60);
const clock = (ms) => new Date(ms).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
function dayDate(d) { const x = new Date(); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() + d); return x; }
const day0 = () => dayDate(0).getTime();
// tahmin dizilerindeki (bugün 00:00'dan itibaren 96 saat) kesirli konum
function curHours() {
  const h = mode === 'obs' && obsFrames.length ? (obsFrames[obsIdx].t - day0()) / 3.6e6 : day * 24 + mins / 60;
  return Math.max(0, Math.min(DAYS * 24 - 1, h));
}
const hourOf = () => Math.floor(curHours()) % 24;

// Gün sekmeleri
// Güncel (RainViewer radarı + EUMETSAT uydu) ücretsiz koşullarında ticari kullanıma kapalı;
// config.js'te WX_OBS = true yapılırsa (kişisel kullanım ya da lisans alındığında) görünür.
const OBS = window.WX_OBS === true;
const TABS = [...(OBS ? [{ k: 'obs', label: tx('nowTab') }] : []), ...Array.from({ length: DAYS }, (_, d) => ({
  k: d, label: d === 0 ? tx('today') : d === 1 ? tx('tomorrow') : dayDate(d).toLocaleDateString(LOCALE, { weekday: 'short' }),
}))];
$('days').innerHTML = TABS.map((t) => `<button class="tab${t.k === 'obs' ? ' obs' : ''}" data-k="${t.k}">${t.label}</button>`).join('');
$('days').querySelectorAll('.tab').forEach((b) => (b.onclick = () => selectTab(b.dataset.k === 'obs' ? 'obs' : +b.dataset.k)));

function selectTab(k) {
  const wasMode = mode;
  if (k === 'obs') { mode = 'obs'; if (!obsFrames.length) toast(tx('radarLoading')); obsIdx = Math.max(0, obsFrames.length - 1); }
  else { mode = 'fc'; day = k; }
  $('days').querySelectorAll('.tab').forEach((b) => b.classList.toggle('on', b.dataset.k === String(k)));
  if (wasMode !== mode || !ticksBuilt) buildTicks();
  if (playT) { stopPlay(); startPlay(); }
  syncObsLayers();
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
  if (mode === 'fc') {
    sMax = MAXM; s.min = 0; s.max = MAXM; s.step = STEP;
    for (let m = 0; m <= MAXM; m += 15) {
      const maj = m % 60 === 0;
      html += `<i class="${maj ? 'maj' : 'min'}" style="left:${posCss(m)}"></i>`;
      if (maj) html += `<span data-v="${m / 60}" style="left:${posCss(m)}">${pad2(m / 60)}</span>`;
    }
  } else {
    sMax = Math.max(obsFrames.length - 1, 1); s.min = 0; s.max = sMax; s.step = 1;
    obsFrames.forEach((f, i) => {
      const maj = new Date(f.t).getMinutes() % 30 === 0;
      html += `<i class="${maj ? 'maj' : 'min'}" style="left:${posCss(i)}"></i>`;
      if (maj) html += `<span data-v="${i}" style="left:${posCss(i)}">${clock(f.t)}</span>`;
    });
  }
  $('ticks').innerHTML = html;
}
$('slider').oninput = (e) => {
  if (mode === 'fc') mins = +e.target.value; else obsIdx = +e.target.value;
  render();
};
function shiftMins(dm) {
  if (mode === 'obs') { obsIdx = Math.max(0, Math.min(obsFrames.length - 1, obsIdx + Math.sign(dm) * (Math.abs(dm) >= 60 ? 6 : 1))); return render(); }
  let m = mins + dm;
  if (m < 0) { if (day > 0) { m += 1440; selectTab(day - 1); } else m = 0; }
  if (m > MAXM) { if (day < DAYS - 1) { m -= 1440; selectTab(day + 1); } else m = MAXM; }
  mins = Math.max(0, Math.min(MAXM, m));
  render();
}
$('prevM').onclick = () => shiftMins(-STEP);
$('nextM').onclick = () => shiftMins(STEP);
$('prevH').onclick = () => shiftMins(-60);
$('nextH').onclick = () => shiftMins(60);

// Oynat / Durdur (seçili günü ya da son 2 saati döngüde oynatır)
let playT = null;
function startPlay() {
  $('playBtn').textContent = '⏸';
  playT = setInterval(() => {
    if (mode === 'obs') { if (obsFrames.length) obsIdx = (obsIdx + 1) % obsFrames.length; }
    else mins = mins + 10 > MAXM ? 0 : mins + 10;
    render();
  }, mode === 'obs' ? 550 : 120);
}
function stopPlay() { clearInterval(playT); playT = null; $('playBtn').textContent = '▶'; }
$('playBtn').onclick = () => (playT ? stopPlay() : startPlay());

// ═══════════════ ANA ÇİZİM ═══════════════
let lastCardsKey = '';
function render() {
  let label, sub, sv;
  if (mode === 'obs') {
    const f = obsFrames[obsIdx];
    label = f ? clock(f.t) : '--:--'; sub = tx('realRadar'); sv = obsIdx;
  } else {
    label = hhmm(mins); sv = mins;
    sub = dayDate(day).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
  }
  $('timeLbl').innerHTML = `${label}<small>${sub}</small>`;
  $('slider').value = sv;
  const bub = $('bubble'); bub.textContent = label; bub.style.left = posCss(sv);
  const onV = mode === 'fc' ? Math.floor(mins / 60) : obsIdx;
  $('ticks').querySelectorAll('span').forEach((s) => s.classList.toggle('on', +s.dataset.v === onV));

  buildField();
  if (mode === 'obs') { pc.style.display = 'none'; showObsFrame(); }
  else { pc.style.display = ''; drawForecast(); }
  updateCities();
  const ck = (mode === 'obs' ? 'o' : day) + '|' + hourOf();
  if (ck !== lastCardsKey) { lastCardsKey = ck; renderHours(); } else updateNow();
}

// ═══════════════ TAHMİN VERİSİ (NOAA GFS → kendi dosyalarımız) ═══════════════
// gfs-pipeline/gfs_build.py her model çalıştırmasında (günde 4 kez) dünyanın tamamı için
// saat başına bir kayıpsız WebP üretir. Uygulama sadece ihtiyaç duyduğu saatleri indirir;
// istek sınırı yok, harita her yerde ve her yakınlaştırmada aynı anda dolu.
const DATA_URL = window.WX_DATA_URL || 'gfs/';
const GW = 720, GA = 361;            // A bölümü: 0.5° (bulut, yağış, kar); B bölümü: 1° (rüzgar, sıcaklık)
const KEEP_HOURS = 36;
let meta = null, lastMetaRetry = 0;
const grids = new Map(), loading = new Map();

async function loadMeta() {
  try {
    const r = await fetch(DATA_URL + 'latest.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status);
    const m = await r.json();
    m.t0 = Date.parse(m.start);
    if (!meta || m.path !== meta.path) { meta = m; grids.clear(); loading.clear(); }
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

function loadHour(h) {
  if (!meta || h < 0 || h >= meta.hours) return Promise.resolve(null);
  if (grids.has(h)) return Promise.resolve(grids.get(h));
  if (loading.has(h)) return loading.get(h);
  const path = meta.path;
  const job = (async () => {
    const r = await fetch(`${DATA_URL}${path}h${String(h).padStart(3, '0')}.webp`);
    if (!r.ok) throw new Error(r.status);
    const bmp = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    if (bmp.width !== GW || bmp.height < GA + 181) throw new Error('bad');   // beklenmeyen dosya → kullanma
    const cv = document.createElement('canvas');
    cv.width = bmp.width; cv.height = bmp.height;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(bmp, 0, 0);
    const d = cx.getImageData(0, 0, bmp.width, bmp.height).data;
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
  })().catch((e) => {
    // yeni model çalıştırması yayınlanınca eski klasör kalkar → güncel listeyi tekrar oku
    if (e.message === '404' && Date.now() - lastMetaRetry > 60000) { lastMetaRetry = Date.now(); loadMeta(); }
    return null;
  });
  loading.set(h, job);
  job.then(() => loading.delete(h));
  return job;
}

// Bir ızgaradan enlem/boylamda tüm değerler: [yağış mm/sa, kar oranı, bulut 0-1, u km/sa, v km/sa, sıcaklık °C]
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
  return out;
}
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
    const base = mode === 'obs' ? 0 : day * 24, cur = curHours();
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
  let d = 0.5;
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
  const P = new Float32Array(rows * cols), SF = new Float32Array(rows * cols), C = new Float32Array(rows * cols);
  const U = new Float32Array(rows * cols), V = new Float32Array(rows * cols);
  // uzaktan bakarken hücre alanının ortalaması alınır → küçük kırıntılar yerine yumuşak yağış alanları
  const sub = Math.min(3, Math.round(R.d / 0.5)), off = [];
  for (let a = 0; a < sub; a++) for (let b = 0; b < sub; b++) off.push([(a - (sub - 1) / 2) * R.d / sub, (b - (sub - 1) / 2) * R.d / sub]);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const la = (R.i0 + r) * R.d, lo = (R.j0 + c) * R.d, n = r * cols + c;
    let v = sampleTime(hf, la, lo);
    if (sub > 1) {
      v = v.map(() => 0);
      for (const [dy, dx] of off) { const w = sampleTime(hf, la + dy, lo + dx); for (let k = 0; k < 6; k++) v[k] += w[k] / off.length; }
      v[0] *= 1.6;   // ortalama alınınca seyrelen yağış görünür kalsın
    }
    P[n] = v[0]; SF[n] = v[1]; C[n] = v[2]; U[n] = v[3]; V[n] = v[4];
  }
  F = { ...R, rows, cols, P, SF, C, U, V };
}
// Hava durumu kodu (WMO benzeri) ve gündüz/gece — simgeler için
function wxCode(P, SF, C) {
  if (P >= 0.1) {
    if (SF > 0.5) return P < 0.5 ? 71 : P < 2 ? 73 : 75;
    return P < 0.5 ? 61 : P < 3 ? 63 : 65;
  }
  return C < 0.15 ? 0 : C < 0.45 ? 1 : C < 0.8 ? 2 : 3;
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
const FLOW_H = 5;   // akış dokusu döngüsü (saat)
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
  if (!buf || buf.n !== W * H) buf = { n: W * H, mm: new Float32Array(W * H), sf: new Float32Array(W * H), ca: new Float32Array(W * H), cl: new Float32Array(W * H) };
  const { mm, sf, ca, cl } = buf;
  const lat = new Float64Array(H), lon = new Float64Array(W), coslat = new Float64Array(H);
  const my = new Float64Array(H);
  for (let y = 0; y < H; y++) {
    lat[y] = map.containerPointToLatLng([0, (y + 0.5) * RES]).lat;
    coslat[y] = Math.max(0.2, Math.cos((lat[y] * Math.PI) / 180));
    my[y] = Math.log(Math.tan(Math.PI / 4 + (lat[y] * Math.PI) / 360)) * 180 / Math.PI; // Mercator: doku her enlemde eşit oranlı
  }
  for (let x = 0; x < W; x++) lon[x] = map.containerPointToLatLng([(x + 0.5) * RES, 0]).lng;

  // akış dokusu: iki fazlı kayma, rüzgarla sürekli hareket (dikiş görünmeden)
  const T = curHours(), ph1 = (T / FLOW_H) % 1, ph2 = (ph1 + 0.5) % 1, blend = Math.abs(1 - 2 * ph1);
  const ppd = 256 * 2 ** map.getZoom() / 360;   // ekran pikseli / boylam derecesi
  const tpd = ppd / TX, k = tpd / 111;           // derece → doku pikseli, km → doku pikseli
  // ızgara konumları satır/sütun başına bir kez hesaplanır (piksel başına nesne üretilmez → akıcı)
  const FP = F.P, FC = F.C, FS = F.SF, FU = F.U, FV = F.V, cols = F.cols;
  const cj = new Int32Array(W), ctx_ = new Float32Array(W);
  for (let x = 0; x < W; x++) { const fj = lon[x] / F.d - F.j0, j = Math.floor(fj); cj[x] = j < 0 || j >= cols - 1 ? -1 : j; ctx_[x] = fj - j; }
  const doRain = show.rain, doCloud = show.cloud, minP = MIN_MM * 0.3;
  mm.fill(0); ca.fill(0);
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
    if (!doCloud || !(Cc > 0.04)) continue;      // bulut yoksa doku hesabı atlanır
    const u = FU[a0] * w0 + FU[a0 + 1] * w1 + FU[a2] * w2 + FU[a2 + 1] * w3 || 0;
    const v = FV[a0] * w0 + FV[a0 + 1] * w1 + FV[a2] * w2 + FV[a2 + 1] * w3 || 0;
    const bx = lon[x] * tpd, by = -my[y] * tpd;
    const dx = (u / coslat[y]) * k * FLOW_H, dy = (-v / coslat[y]) * k * FLOW_H;
    const nA = nz(NOISE, bx - dx * ph1, by - dy * ph1), nB = nz(NOISE, bx - dx * ph2 + 97, by - dy * ph2 + 53);
    const nc = nA * blend + nB * (1 - blend);
    const fA = nz(NOISE2, 2 * (bx - dx * ph1), 2 * (by - dy * ph1)), fB = nz(NOISE2, 2 * (bx - dx * ph2) + 41, 2 * (by - dy * ph2) + 17);
    const nf = fA * blend + fB * (1 - blend);
    // bulut örtüsü oranı kadar alan dokudan "kesilir": %30 → dağınık bulut kümeleri, %100 → kalın tabaka
    const nn = nc * 0.7 + nf * 0.3, thr = 1 - Cc;
    const dens = smooth(thr - 0.15, thr + 0.25, nn) * (0.3 + 0.65 * Cc) * (0.75 + 0.25 * nf);
    ca[n] = Math.min(0.92, dens);
    cl[n] = 0.62 + 0.38 * smooth(0.2, 0.8, nf * 0.6 + nn * 0.4);   // gölgeli/parlak kısımlar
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

// ═══════════════ GÜNCEL: GERÇEK UYDU BULUTLARI + RADAR ═══════════════
// EUMETSAT MTG 10.5 µm kızılötesi görüntü. Soğuk/yüksek bulutlar parlak görünür;
// parlaklığı saydamlığa çevirip yerdeki ısıyı ayıklıyoruz → sadece bulutlar kalır.
const SatLayer = L.GridLayer.extend({
  createTile(coords, done) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 256;
    const z = coords.z, n = 2 ** z, x = ((coords.x % n) + n) % n, R = 20037508.342789244, sz = (2 * R) / n;
    const minx = -R + x * sz, maxy = R - coords.y * sz;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const ctx = tile.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, 256, 256), D = d.data;
      for (let i = 0; i < D.length; i += 4) {
        const gv = D[i];
        // ölçülen aralık: deniz/kara ≈ 60–100, bulutlar ≈ 105–180 (soğudukça parlak)
        const a = smooth(100, 150, gv);
        const l = 185 + 70 * smooth(110, 175, gv);
        D[i] = l; D[i + 1] = l + 2; D[i + 2] = Math.min(255, l + 6); D[i + 3] = a * 235;
      }
      ctx.putImageData(d, 0, 0);
      done(null, tile);
    };
    img.onerror = () => done(null, tile);
    img.src = 'https://view.eumetsat.int/geoserver/wms?service=WMS&version=1.3.0&request=GetMap' +
      '&layers=mtg_fd:ir105_hrfi&styles=mtg_fd:mtg_fd_ir105_hrfi_grayscale&crs=EPSG:3857' +
      `&bbox=${minx},${maxy - sz},${minx + sz},${maxy}&width=256&height=256&format=image/png&time=${this.options.time}`;
    return tile;
  },
});
let rvHost = '';
const radarLayers = new Map(), satLayers = new Map();
const satKey = (t) => new Date(Math.floor(t / 1800000) * 1800000).toISOString().replace('.000', ''); // 30 dk'lık uydu kareleri

async function loadObs() {
  try {
    const j = await (await fetch('https://api.rainviewer.com/public/weather-maps.json', { cache: 'no-store' })).json();
    rvHost = j.host;
    const was = obsFrames.length;
    obsFrames = (j.radar?.past || []).map((f) => ({ t: f.time * 1000, path: f.path }));
    if (mode === 'obs') { if (!was) obsIdx = obsFrames.length - 1; buildTicks(); syncObsLayers(); render(); }
  } catch { /* gözlem verisi yoksa sadece tahmin çalışır */ }
}
function syncObsLayers() {
  const want = mode === 'obs';
  const rk = new Set(), sk = new Set();
  if (want) obsFrames.forEach((f) => { rk.add(f.path); sk.add(satKey(f.t)); });
  for (const [k, l] of radarLayers) if (!rk.has(k)) { map.removeLayer(l); radarLayers.delete(k); }
  for (const [k, l] of satLayers) if (!sk.has(k)) { map.removeLayer(l); satLayers.delete(k); }
  if (!want) return;
  obsFrames.forEach((f) => {
    if (!radarLayers.has(f.path)) radarLayers.set(f.path, L.tileLayer(`${rvHost}${f.path}/256/{z}/{x}/{y}/2/1_1.png`,
      { opacity: 0, maxNativeZoom: 7, maxZoom: 12, zIndex: 20, attribution: '© RainViewer' }).addTo(map));
    const s = satKey(f.t);
    if (!satLayers.has(s)) satLayers.set(s, new SatLayer({ time: s, opacity: 0, maxNativeZoom: 8, maxZoom: 12, zIndex: 15,
      attribution: '© EUMETSAT' }).addTo(map));
  });
}
function showObsFrame() {
  const f = obsFrames[obsIdx];
  const sk = f ? satKey(f.t) : '';
  for (const [k, l] of radarLayers) l.setOpacity(show.rain && f && k === f.path ? 0.9 : 0);
  for (const [k, l] of satLayers) l.setOpacity(show.cloud && k === sk ? 0.95 : 0);
}

// ═══════════════ RÜZGAR AKIŞI ═══════════════
const wc = $('wind'), wctx = wc.getContext('2d');
let particles = [], windOn = true;
const dpr = 1;   // rüzgar çizgileri için yeterli; grafik yükü düşük kalır
const DENSITY = 750, SPEED = 0.054;   // 30 kare/sn için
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
      html = `<div class="${cls}"><b><span>${wmo(wxCode(v[0], v[1], v[2]), isDay(c[1], c[2], ms))[0]}</span>${tmp}°</b><small>${c[0]}</small></div>`;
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
  const parts = [info.country, info.admin, info.name && info.name !== info.admin ? info.name : ''].filter(Boolean);
  $('stamp').textContent = parts.length ? parts.join(' · ') : (point ? `${point.lat.toFixed(2)}, ${point.lon.toFixed(2)}` : '');
  if (info.name || info.admin) $('fcPlace').textContent = info.name || info.admin;
}
function updateNow() {
  if (!point || !meta) return;
  const t = curHours(), ms = msOf(t), v = sampleTime(hIdx(ms), point.lat, point.lon);
  if (!v) { $('fcNow').textContent = tx('loading'); return; }
  const [sp, dir] = windOf(v[3], v[4]);
  $('fcNow').textContent = `${Math.round(v[5])}° ${wmo(wxCode(v[0], v[1], v[2]), isDay(point.lat, point.lon, ms))[1]} · ` +
    `${ARROWS[dirIdx(dir)]} ${DIRS[dirIdx(dir)]} ${Math.round(sp)} ${tx('kmh')}`;
}
function renderHours() {
  if (!point) return;
  if (!meta) return;
  const dd = mode === 'obs' ? 0 : day, start = dd * 24, cur = hourOf();
  updateNow();
  $('hours').innerHTML = Array.from({ length: 24 }, (_, i) => {
    const ms = msOf(start + i), g = grids.get(Math.round(hIdx(ms)));
    if (!g) return `<div class="h${i === cur ? ' sel' : ''}" data-h="${i}"><div>${pad2(i)}:00</div><div class="ic">·</div><b>…</b></div>`;
    const v = sampleAt(g, point.lat, point.lon), [sp, dir] = windOf(v[3], v[4]);
    return `<div class="h${i === cur ? ' sel' : ''}" data-h="${i}">
        <div>${pad2(i)}:00</div>
        <div class="ic">${wmo(wxCode(v[0], v[1], v[2]), isDay(point.lat, point.lon, ms))[0]}</div>
        <b>${Math.round(v[5])}°</b>
        <div class="p">${Math.round(v[2] * 100)}% ☁</div>
        <div>${v[0] >= 0.1 ? v[0].toFixed(1) + 'mm' : '&nbsp;'}</div>
        <div style="color:#a5c3d9">${ARROWS[dirIdx(dir)]} ${Math.round(sp)}</div>
      </div>`;
  }).join('');
  $('hours').querySelectorAll('.h').forEach((el) => (el.onclick = () => {
    if (mode === 'obs') selectTab(0);
    mins = +el.dataset.h * 60; render();
  }));
  const sel = $('hours').querySelector('.sel');
  if (sel) $('hours').scrollTo({ left: sel.offsetLeft - $('hours').clientWidth / 2 + sel.clientWidth / 2, behavior: 'smooth' });
}
async function forecast(lat, lon) {
  // kendi konumunda mavi nokta yeterli; başka bir yere dokunulunca iğne gösterilir
  const atMe = me && Math.abs(me.lat - lat) < 1e-6 && Math.abs(me.lon - lon) < 1e-6;
  if (atMe) { if (marker) { map.removeLayer(marker); marker = null; } }
  else if (marker) marker.setLatLng([lat, lon]); else marker = L.marker([lat, lon]).addTo(map);
  $('fc').classList.add('show');
  $('fcPlace').textContent = `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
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
map.on('click', (e) => {
  if (!sheet.classList.contains('mini')) { setMini(true); return; }
  setMini(false);
  forecast(e.latlng.lat, e.latlng.lng);
});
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
  if (first) { map.flyTo(ll, Math.max(map.getZoom(), 8)); forecast(me.lat, me.lon); }
  // konum bulundu: izlemeyi bırak (pil); uygulamaya geri dönülünce bir kez yenilenir
  if (watchId !== null) { navigator.geolocation.clearWatch(watchId); watchId = null; }
}
// Konum sürekli izlenir: ilk konum gelince haritada gösterilir; izin sonradan verilse de konum gelince çalışır.
function locate(fromUser) {
  if (!navigator.geolocation) { $('stamp').textContent = tx('noLoc'); return; }
  if (!me) $('stamp').textContent = tx('locating');
  if (watchId !== null) { if (fromUser) toast(tx('locWait'), 3500); return; }
  watchId = navigator.geolocation.watchPosition(gotLocation, (e) => {
    if (e.code !== 1) return;            // geçici hata/zaman aşımı: izlemeye devam
    navigator.geolocation.clearWatch(watchId); watchId = null;
    if (!me) $('stamp').textContent = tx('tapLoc');
    if (fromUser) toast(tx('locDenied'), 4000);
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
$('appVer').textContent = tx('version', { v: '1.2.0' });

// ═══════════════ BAŞLAT ═══════════════
resetParticles();
selectTab(0);
loadMeta();
if (OBS) { loadObs(); setInterval(loadObs, 5 * 60 * 1000); }
locate(false);
setInterval(loadMeta, 15 * 60 * 1000);

// Telefon uygulaması (Capacitor) içinde dosyalar zaten cihazda; service worker sadece web sürümünde
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.Capacitor) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
