// Kamuya açık canlı kameralar + uydudan şimşek
//  • Kameralar: cams.json (gfs-pipeline/cams_build.py her gün üretir; uygulama güncellemesi gerekmez)
//      t:'yt'  → yerleştirmeye izin verilmiş 7/24 canlı yayın, sade oynatıcıyla (düğmesiz) gösterilir
//      t:'img' → açık lisanslı resmi kamera fotoğrafı (ör. Fintraffic, CC BY 4.0), dakikada bir yenilenir
//  • Şimşek: EUMETSAT MTG uydusu Şimşek Görüntüleyici (LI), son ~10 dk. Şimşek olan noktalar
//    çakma animasyonuyla gösterilir. Gözlemdir; yalnızca "şu an"a yakın saatlerde görünür.
(() => {
  const S = {
    tr: { cams: 'Canlı kameralar', ltg: 'Şimşekler (uydu, son 10 dk)', close: 'Kapat', full: 'Tam ekran' },
    en: { cams: 'Live cameras', ltg: 'Lightning (satellite, last 10 min)', close: 'Close', full: 'Full screen' },
  };
  const s = (k) => (S[LANG] || S.en)[k];
  const YT_PAGE = 'https://meak60.github.io/hava-radari/yt.html';
  const show = { cam: true, ltg: false };   // şimşek varsayılan kapalı, ⚡ ile açılır

  const side = document.querySelector('.side');
  const mk = (id, icon, title) => {
    const b = document.createElement('button'); b.id = id; b.className = 'on'; b.textContent = icon; b.title = title;
    side.appendChild(b); return b;
  };
  const bCam = mk('tCam', '📷', s('cams')), bLtg = mk('tLtg', '⚡', s('ltg'));
  bLtg.classList.toggle('on', show.ltg);

  // ═══════════ KAMERALAR ═══════════
  // canlı yayınlar her zaman (uzakta seyreltilmiş), fotoğraf kameraları yakında
  const camMain = L.layerGroup(), camMore = L.layerGroup();
  const icon = L.divIcon({ className: 'camPin', html: '📷', iconSize: [26, 26], iconAnchor: [13, 13] });
  const iconS = L.divIcon({ className: 'camPin small', html: '📷', iconSize: [18, 18], iconAnchor: [9, 9] });
  let ytCams = [];
  fetch(DATA_URL + 'cams.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((j) => {
    (j && j.cams || []).forEach((c) => {
      const yt = (c.t || 'yt') === 'yt';
      if (yt ? !/^[\w-]{11}$/.test(c.id) : !/^https:\/\//.test(c.url || '')) return;
      const m = L.marker([c.lat, c.lon], { icon: yt ? icon : iconS, title: c.name, keyboard: false }).on('click', () => openCam(c));
      if (yt) ytCams.push(m); else m.addTo(camMore);
    });
    updCams();
  }).catch(() => {});
  function updCams() {
    const z = map.getZoom();
    camMain.clearLayers();
    if (show.cam) {
      // ekranda ~60 px'lik hücre başına bir kamera (yakınlaştıkça hepsi açılır)
      const b = map.getBounds().pad(0.2), cell = z >= 10 ? 0 : 60, used = new Set();
      for (const m of ytCams) {
        const ll = m.getLatLng(); if (!b.contains(ll)) continue;
        if (cell) { const p = map.project(ll, z), k = Math.floor(p.x / cell) + ':' + Math.floor(p.y / cell); if (used.has(k)) continue; used.add(k); }
        camMain.addLayer(m);
      }
      camMain.addTo(map);
    } else map.removeLayer(camMain);
    if (show.cam && z >= 7) camMore.addTo(map); else map.removeLayer(camMore);
  }
  map.on('moveend', updCams);

  const box = document.createElement('div'); box.id = 'camBox';
  box.innerHTML = '<div class="camHead"><b></b><span><button class="camF">⛶</button><button class="camX">✕</button></span></div>' +
    '<div class="camVid"></div><div class="camSrc"></div>';
  document.body.appendChild(box);
  const vid = box.querySelector('.camVid'), src = box.querySelector('.camSrc');
  let imgT = null;
  const closeCam = () => { box.style.display = 'none'; box.classList.remove('full'); vid.innerHTML = ''; clearInterval(imgT); };
  box.querySelector('.camX').onclick = closeCam; box.querySelector('.camX').title = s('close');
  // tam ekran (telefon yan çevrilince görüntü ekranı doldurur)
  box.querySelector('.camF').onclick = () => box.classList.toggle('full');
  box.querySelector('.camF').title = s('full');
  function openCam(c) {
    clearInterval(imgT);
    box.querySelector('b').textContent = c.name;
    vid.innerHTML = '';
    if ((c.t || 'yt') === 'yt') {
      const f = document.createElement('iframe');
      // YouTube oynatıcısı sitemizdeki yt.html içinden açılır: iOS'ta uygulama adresi kaynak olarak gitmediği için doğrudan yerleştirme hata 153 verir
      f.src = YT_PAGE + '?v=' + c.id;
      f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.referrerPolicy = 'strict-origin-when-cross-origin';
      vid.appendChild(f); src.textContent = '';
    } else {
      const im = document.createElement('img'); im.alt = c.name;
      const load = () => (im.src = c.url + (c.url.includes('?') ? '&' : '?') + 't=' + Math.floor(Date.now() / 60e3));
      load(); imgT = setInterval(load, 60e3);
      vid.appendChild(im); src.textContent = c.src || '';
    }
    box.style.display = 'block';
  }

  // ═══════════ ŞİMŞEK (MTG LI) ═══════════
  const lc = document.createElement('canvas'); lc.id = 'ltgCanvas';
  map.getContainer().appendChild(lc);
  const lx = lc.getContext('2d');
  // parıltı: önceden çizilmiş yumuşak ışık lekesi
  const glow = document.createElement('canvas'); glow.width = glow.height = 96;
  { const g = glow.getContext('2d'), gr = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, 'rgba(255,250,200,.95)');
    gr.addColorStop(0.35, 'rgba(255,210,60,.45)'); gr.addColorStop(0.7, 'rgba(255,140,0,.12)'); gr.addColorStop(1, 'rgba(255,120,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 96, 96); }

  let pts = [], ltgOn = false, raf = 0, fetchT = 0, reqId = 0;
  const DPR = 1;   // telefonun grafik birimini yormamak için tam çözünürlük kullanılmaz
  function sizeCanvas() {
    const sz = map.getSize();
    lc.width = sz.x * DPR; lc.height = sz.y * DPR; lc.style.width = sz.x + 'px'; lc.style.height = sz.y + 'px';
  }
  const stamp5 = () => { const d = new Date(Date.now() - 12 * 60e3); d.setUTCMinutes(Math.floor(d.getUTCMinutes() / 5) * 5, 0, 0); return d.toISOString(); };

  async function fetchLtg() {
    const id = ++reqId, sz = map.getSize(), b = map.getPixelBounds();
    const w = Math.max(64, Math.round(sz.x / 2)), h = Math.max(64, Math.round(sz.y / 2));
    const p1 = L.CRS.EPSG3857.project(map.unproject(b.getBottomLeft())), p2 = L.CRS.EPSG3857.project(map.unproject(b.getTopRight()));
    const url = 'https://view.eumetsat.int/geoserver/ows?service=WMS&version=1.3.0&request=GetMap&layers=mtg_fd:li_afa&styles=' +
      `&crs=EPSG:3857&bbox=${p1.x},${p1.y},${p2.x},${p2.y}&width=${w}&height=${h}&format=image/png&transparent=true&time=${stamp5()}`;
    try {
      const bmp = await createImageBitmap(await (await fetch(url)).blob());
      if (id !== reqId) return;
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'); g.drawImage(bmp, 0, 0);
      const D = g.getImageData(0, 0, w, h).data;
      // komşu pikselleri 3x3 hücrelerde birleştir
      const cell = new Map();
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (D[(y * w + x) * 4 + 3] < 30) continue;
        const k = ((y / 3) | 0) * 10000 + ((x / 3) | 0), e = cell.get(k);
        if (e) { e.n++; e.x += x; e.y += y; } else cell.set(k, { n: 1, x, y });
      }
      const now = performance.now(), out = [];
      for (const e of cell.values()) {
        const ll = map.containerPointToLatLng([(e.x / e.n) * sz.x / w, (e.y / e.n) * sz.y / h]);
        out.push({ ll, w: Math.min(1, e.n / 6), next: now + Math.random() * 2500, t0: -1e9, bolt: null });
      }
      out.sort((a, b2) => b2.w - a.w);
      pts = out.slice(0, 120);
    } catch (e) { /* ağ yoksa sessiz geç */ }
  }

  function makeBolt(len) {          // aşağı inen kırık çizgi + bazen bir dal
    const seg = [[0, 0]]; let x = 0, y = 0; const n = 5 + (Math.random() * 3 | 0);
    for (let i = 0; i < n; i++) { x += (Math.random() - 0.5) * len * 0.5; y += len / n; seg.push([x, y]); }
    let br = null;
    if (Math.random() < 0.5) { const k = 2 + (Math.random() * (n - 2) | 0); br = [seg[k]]; let bx = seg[k][0], by = seg[k][1];
      for (let i = 0; i < 3; i++) { bx += (Math.random() < 0.5 ? -1 : 1) * len * 0.18; by += len * 0.12; br.push([bx, by]); } }
    return { seg, br };
  }
  // tek çakmanın parlaklığı: 2-3 hızlı titreşim, sonra sönme (0..1)
  const flash = (dt) => dt < 0 || dt > 700 ? 0 : Math.max(Math.exp(-dt / 70), 0.8 * Math.exp(-Math.abs(dt - 120) / 45), 0.55 * Math.exp(-Math.abs(dt - 260) / 60));

  let lastF = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - lastF < 50) return;   // saniyede en fazla 20 kare
    lastF = now;
    lx.setTransform(DPR, 0, 0, DPR, 0, 0);
    lx.clearRect(0, 0, lc.width, lc.height);
    if (!pts.length) return;
    const zf = Math.max(0.6, Math.min(1.6, (map.getZoom() - 3) / 4));
        for (const p of pts) {
      if (now >= p.next) {
        p.t0 = now; p.next = now + 900 + Math.random() * (5200 - 3200 * p.w);
        p.bolt = Math.random() < 0.25 + 0.3 * p.w ? makeBolt((12 + 12 * p.w) * zf) : null;
      }
      const c = map.latLngToContainerPoint(p.ll), f = flash(now - p.t0);
      lx.globalAlpha = 0.10 + 0.08 * p.w; const r0 = (4 + 3 * p.w) * zf;   // sürekli hafif iz: burada fırtına var
      lx.drawImage(glow, c.x - r0, c.y - r0, r0 * 2, r0 * 2);
      if (f < 0.02) continue;
      const r = (7 + 8 * p.w) * zf * (0.7 + 0.4 * f);
      lx.globalAlpha = Math.min(0.6, f * 0.6);
      lx.drawImage(glow, c.x - r, c.y - r, r * 2, r * 2);
      if (p.bolt && f > 0.25) {
        lx.save(); lx.translate(c.x, c.y - (12 + 12 * p.w) * zf * 0.5);
        lx.strokeStyle = 'rgba(255,240,190,' + Math.min(0.8, f) + ')'; lx.lineJoin = 'round';
        const path = (a, wdt) => { lx.lineWidth = wdt; lx.beginPath(); lx.moveTo(a[0][0], a[0][1]); for (let i = 1; i < a.length; i++) lx.lineTo(a[i][0], a[i][1]); lx.stroke(); };
        path(p.bolt.seg, 1.4 * zf); if (p.bolt.br) path(p.bolt.br, 0.8 * zf);
        lx.restore();
      }
    }
    lx.globalAlpha = 1;
  }

  function setLtg(on) {
    if (on === ltgOn) return;
    ltgOn = on;
    if (on) { sizeCanvas(); lc.style.display = 'block'; fetchLtg(); raf = requestAnimationFrame(frame); }
    else { cancelAnimationFrame(raf); lc.style.display = 'none'; pts = []; }
  }
  function updLtg() {
    const now = new Date(), nowM = now.getHours() * 60 + now.getMinutes();
    setLtg(show.ltg && day === 0 && Math.abs(mins - nowM) <= 60);   // şu ana ±1 saat
  }
  map.on('zoomstart', () => { if (ltgOn) lc.style.visibility = 'hidden'; });
  map.on('moveend zoomend resize', () => {
    if (!ltgOn) return;
    sizeCanvas(); lc.style.visibility = 'visible';
    clearTimeout(fetchT); fetchT = setTimeout(fetchLtg, 350);
  });
  setInterval(() => ltgOn && fetchLtg(), 5 * 60e3);

  const r0 = render;
  render = function () { r0(); updLtg(); };

  bCam.onclick = () => { show.cam = !show.cam; bCam.classList.toggle('on', show.cam); updCams(); if (!show.cam) closeCam(); };
  bLtg.onclick = () => { show.ltg = !show.ltg; bLtg.classList.toggle('on', show.ltg); updLtg(); };
  updLtg();
})();
