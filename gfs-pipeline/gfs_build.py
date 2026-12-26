"""
GFS → Boran Hava Durumu veri dosyaları

NOAA GFS 0.25° modelini (kamu malı, ücretsiz, ticari kullanım serbest) AWS açık veri
arşivinden indirir ve uygulama için her saate bir PNG dosyası üretir.

Her saat dosyası 720 × 542 piksellik kayıpsız WebP görüntüdür (RGB, iki bölüm):
  A (satır 0-360, 0.5° ızgara, 720 sütun):
      R = bulut % ×2.55 (4'lük adım)   G = yağış √(mm/sa)×50   B = kar oranı ×255
  B (satır 361-541, 1° ızgara, ilk 360 sütun):
      R = u m/s ×2 + 128   G = v m/s ×2 + 128   B = (sıcaklık °C + 60)×2
  B (aynı satırlar, son 360 sütun, 1°)                                   [format 3]
      R = rüzgar hamlesi m/s ×4 (8'lik adım)   G = (hissedilen °C + 60)×2   B = bağıl nem % ×2.55 (%5'lik adım)
  C (satır 542-722, 1° ızgara, ilk 360 sütun)                             [format 3]
      R = görüş mesafesi ×100 m (sınıflı: 3, 7, 15, 35, 80, 200)
      G = √(kar kalınlığı cm)×16 (8'lik adım)   B = √(CAPE J/kg)×4 (16'lık adım)
  Adımlar dosyayı küçük tutar (sıkıştırma); uygulama için yeterli hassasiyet.
  Eski uygulamalar yalnız A ve B'nin ilk yarısını okur; ekler onları bozmaz.
  Her bölümde ilk satır 90°K, ilk sütun 0° boylam; güneye ve doğuya doğru artar.

Çıktı:
  <out>/latest.json                  → {"run": ..., "start": <UTC ISO>, "hours": N, "path": "<klasör>/"}
  <out>/<YYYYMMDDHH>/h000.webp ...     → saat 0 = start

Kullanım:
  python gfs_build.py --out ../radar-app/gfs                (tamamı: 168 saat)
  python gfs_build.py --out ../radar-app/gfs --hours 30     (deneme için daha az)
"""
import argparse, datetime as dt, io, json, os, shutil, sys, time, urllib.request, urllib.error
import threading
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import eccodes
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ecmwf_open

EC_W = 0.5           # ECMWF payı (GFS ile eşit ağırlık: iki modelin ortalaması tek modelden daha isabetli)
HIGH_W = 0.4         # ince yüksek bulutun görünen bulut payı (ICON-EU ile aynı)

BASE = "https://noaa-gfs-bdp-pds.s3.amazonaws.com"
ECC = threading.Lock()   # eccodes iş parçacığı güvenli değil
UA = {"User-Agent": "hava-radari-gfs-pipeline/1.0"}
HOURS_BACK = 12      # UTC 00 öncesi kaç saat (doğudaki saat dilimlerinin gece yarısı için)
HOURLY_MAX = 120     # GFS'in saatlik dosya verdiği son saat; sonrası 3 saatlik
MAX_LEAD = 240
H = 3600


def url(cycle, lead, idx=False):
    d, c = cycle.strftime("%Y%m%d"), cycle.strftime("%H")
    return f"{BASE}/gfs.{d}/{c}/atmos/gfs.t{c}z.pgrb2.0p25.f{lead:03d}" + (".idx" if idx else "")


def get(u, rng=None, tries=4):
    for k in range(tries):
        try:
            req = urllib.request.Request(u, headers=dict(UA, **({"Range": f"bytes={rng[0]}-{rng[1]}"} if rng else {})))
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            err = e
        except Exception as e:
            err = e
        time.sleep(2 * (k + 1))
    raise RuntimeError(f"{u}: {err}")


def exists(u):
    try:
        req = urllib.request.Request(u, method="HEAD", headers=UA)
        with urllib.request.urlopen(req, timeout=30):
            return True
    except Exception:
        return False


def window_start(run):
    return run.replace(hour=0) - dt.timedelta(hours=HOURS_BACK)


def file_lead(lead):
    """İstenen saat için okunacak dosya (120'den sonra en yakın önceki 3 saatlik dosya)."""
    return lead if lead <= HOURLY_MAX else lead - lead % 3


def last_lead(run, hours):
    end = window_start(run) + dt.timedelta(hours=hours - 1)
    return file_lead(min(MAX_LEAD, int((end - run).total_seconds() // H)))


def latest_cycle(hours):
    now = dt.datetime.now(dt.timezone.utc).replace(minute=0, second=0, microsecond=0)
    c = now.replace(hour=now.hour - now.hour % 6)
    for _ in range(12):
        # NOAA dosyaları sırasız yükleyebiliyor: 120. saati ve sonraki tüm 3 saatlik dosyaları kontrol et
        need = [min(HOURLY_MAX, last_lead(c, hours))] + list(range(HOURLY_MAX + 3, last_lead(c, hours) + 1, 3))
        if all(exists(url(c, L, idx=True)) for L in need):
            return c
        c -= dt.timedelta(hours=6)
    sys.exit("Uygun GFS çalıştırması bulunamadı")


# ── .idx dosyasından istenen mesajların bayt aralıkları ──
def parse_idx(text):
    lines = [l.split(":") for l in text.decode().strip().splitlines()]
    out = []
    for n, p in enumerate(lines):
        start = int(p[1])
        end = int(lines[n + 1][1]) - 1 if n + 1 < len(lines) else None
        out.append({"var": p[3], "lev": p[4], "time": p[5], "start": start, "end": end})
    return out


def pick(idx, var, lev, avg=False):
    c = [m for m in idx if m["var"] == var and m["lev"] == lev]
    if not avg:
        inst = [m for m in c if " ave " not in m["time"] and " acc " not in m["time"]]
        c = inst or c
    return c[0] if c else None


def field(cycle, lead, idx, var, lev):
    m = pick(idx, var, lev)
    if not m:
        return None, None
    data = get(url(cycle, lead), (m["start"], m["end"] if m["end"] is not None else m["start"] + 50_000_000))
    with ECC:
        gid = eccodes.codes_new_from_message(data)
        try:
            ni, nj = eccodes.codes_get(gid, "Ni"), eccodes.codes_get(gid, "Nj")
            vals = eccodes.codes_get_values(gid).reshape(nj, ni)
        finally:
            eccodes.codes_release(gid)
    return vals, m["time"]


def apcp(cycle, lead, idx):
    """Bu saatte düşen yağış (mm). GFS yağışı 6 saatlik kovalarda biriktirir."""
    if lead == 0:
        return None
    m = pick(idx, "APCP", "surface", avg=True)
    if not m:
        return None
    acc, t = field(cycle, lead, idx, "APCP", "surface")
    a, b = t.split(" ")[0].split("-")          # "6-9 hour acc fcst" → 6, 9
    a = int(a)
    step = step_of(lead)                        # 120. saatten sonra dosyalar 3 saatlik
    if lead - step == a:
        return acc / step                       # saat başına mm
    prev_idx = parse_idx(get(url(cycle, lead - step, idx=True)))
    prev, _ = field(cycle, lead - step, prev_idx, "APCP", "surface")
    return np.maximum(acc - prev, 0) / step


def step_of(lead):
    """GFS 0.25° dosya aralığı: 120. saate kadar saatlik, sonrası 3 saatlik."""
    return 1 if lead <= HOURLY_MAX else 3


def down2(a):
    """0.25° → 0.5° (2×2 ortalama; kutup satırları korunur)"""
    nj, ni = a.shape                            # 721 × 1440
    b = 0.5 * (a + np.roll(a, -1, axis=1))      # boylam çifti
    b = b[:, ::2]                               # 721 × 720
    c = np.empty((361, 720), dtype=np.float64)
    c[0], c[-1] = b[0], b[-1]
    c[1:-1] = 0.25 * b[1:718:2] + 0.5 * b[2:719:2] + 0.25 * b[3:720:2]
    return c


def build_hour(cycle, lead, ec=None):
    idx = parse_idx(get(url(cycle, lead, idx=True)))
    lo, _ = field(cycle, lead, idx, "LCDC", "low cloud layer")
    mi, _ = field(cycle, lead, idx, "MCDC", "middle cloud layer")
    hi, _ = field(cycle, lead, idx, "HCDC", "high cloud layer")
    if lo is not None and mi is not None and hi is not None:
        cloud = np.maximum.reduce([lo, mi, HIGH_W * hi])     # görünen bulut: ince yüksek bulut "kapalı" yapmaz
    else:
        cloud, _ = field(cycle, lead, idx, "TCDC", "entire atmosphere")
    tmp, _ = field(cycle, lead, idx, "TMP", "2 m above ground")
    u, _ = field(cycle, lead, idx, "UGRD", "10 m above ground")
    v, _ = field(cycle, lead, idx, "VGRD", "10 m above ground")
    snow, _ = field(cycle, lead, idx, "CSNOW", "surface")
    gust, _ = field(cycle, lead, idx, "GUST", "surface")
    apt, _ = field(cycle, lead, idx, "APTMP", "2 m above ground")
    rh, _ = field(cycle, lead, idx, "RH", "2 m above ground")
    vis, _ = field(cycle, lead, idx, "VIS", "surface")
    snod, _ = field(cycle, lead, idx, "SNOD", "surface")
    cape, _ = field(cycle, lead, idx, "CAPE", "surface")
    prec = apcp(cycle, lead, idx)
    z = np.zeros((721, 1440))
    ext = dict(gust=down2(gust if gust is not None else z),
               apt=down2(apt - 273.15) if apt is not None else None,
               rh=down2(rh if rh is not None else z),
               vis=down2(vis if vis is not None else np.full((721, 1440), 24100.0)),
               snod=down2(np.where((snod >= 0) & (snod < 50), snod, 0) if snod is not None else z),   # denizde "eksik" (9999) → 0
               cape=down2(cape if cape is not None else z))
    cloud = down2(cloud if cloud is not None else z)
    tmp = down2(tmp - 273.15)
    u, v = down2(u), down2(v)
    prec = down2(prec if prec is not None else z)
    snow = down2(snow if snow is not None else z)
    if ext["apt"] is None:
        ext["apt"] = tmp
    e = ec.at(cycle + dt.timedelta(hours=lead)) if ec else None
    if e is not None:
        mix = lambda g, x: (1 - EC_W) * g + EC_W * x
        nt = mix(tmp, e["tmp"])
        ext["apt"] = ext["apt"] + (nt - tmp)          # hissedilen: sıcaklık farkı kadar kaydır
        tmp = nt
        cloud, prec, u, v = mix(cloud, e["cloud"]), mix(prec, e["prec"]), mix(u, e["u"]), mix(v, e["v"])
        snow = mix(snow, e["snow"])
        ext["rh"] = mix(ext["rh"], e["rh"])
        if e["gust"] is not None:
            ext["gust"] = mix(ext["gust"], e["gust"])
    return cloud, prec, tmp, u, v, snow, ext


def encode(cloud, prec, tmp, u, v, snow, ext):
    # kategorik kar bayrağı boşsa çok soğuk yağışı kar say
    snow = np.where((prec > 0.05) & (snow < 0.5) & (tmp < -1.0), 1.0, snow)
    # A: 0.5° bulut / yağış / kar (ayrıntı gereken alanlar)
    A = np.stack([np.round(cloud / 4) * 4 * 2.55,
                  np.where(prec < 0.05, 0, np.sqrt(np.maximum(prec, 0)) * 50),
                  snow * 255], axis=-1)
    # B: 1° rüzgar ve sıcaklık (yumuşak alanlar; dosyayı küçültür)
    h = lambda x: x[::2, ::2]
    B = np.zeros((181, 720, 3))
    B[:, :360] = np.stack([h(u) * 2 + 128, h(v) * 2 + 128, (h(tmp) + 60) * 2], axis=-1)
    q = lambda x, n: np.round(x / n) * n
    # B sağ yarı (1°): rüzgar hamlesi, hissedilen sıcaklık, nem
    B[:, 360:] = np.stack([q(h(ext["gust"]) * 4, 8), (h(ext["apt"]) + 60) * 2, q(h(ext["rh"]) * 2.55, 12.75)], axis=-1)
    # C (1°): görüş (sis), kar kalınlığı, CAPE (fırtına enerjisi)
    vis = h(ext["vis"])
    vcls = np.select([vis < 500, vis < 1000, vis < 2000, vis < 5000, vis < 10000], [3, 7, 15, 35, 80], 200)
    C = np.zeros((181, 720, 3))
    C[:, :360] = np.stack([vcls, q(np.sqrt(np.maximum(h(ext["snod"]), 0) * 100) * 16, 8),
                           q(np.sqrt(np.maximum(h(ext["cape"]), 0)) * 4, 16)], axis=-1)
    img = np.clip(np.rint(np.concatenate([A, B, C], axis=0)), 0, 255).astype(np.uint8)
    bio = io.BytesIO()
    Image.fromarray(img, "RGB").save(bio, "WEBP", lossless=True, method=5)
    return bio.getvalue()


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--hours", type=int, default=168)
    ap.add_argument("--workers", type=int, default=8)
    ap.add_argument("--keep", type=int, default=2, help="saklanacak eski çalıştırma sayısı")
    ap.add_argument("--skip-if-run", default="", help="yayındaki çalıştırma bu ise hiçbir şey yapma")
    a = ap.parse_args()

    run = latest_cycle(a.hours)
    if a.skip_if_run == run.strftime("%Y-%m-%dT%H:00Z"):
        print("Yayındaki veri zaten güncel:", a.skip_if_run)
        return
    start = window_start(run)
    print(f"GFS çalıştırması: {run:%Y-%m-%d %HZ}, başlangıç {start:%Y-%m-%d %HZ}, {a.hours} saat")

    jobs = []
    for h in range(a.hours):
        t = start + dt.timedelta(hours=h)
        if t > run:
            cyc = run
        else:                                   # geçmiş saatler: o saati kapsayan çalıştırmanın 1-6. saati
            back = t - dt.timedelta(hours=1)
            cyc = back.replace(hour=back.hour - back.hour % 6)
        lead = int((t - cyc).total_seconds() // H)
        if lead > MAX_LEAD:
            break
        jobs.append((h, cyc, file_lead(lead)))

    try:
        ec = ecmwf_open.EC.load(start, a.hours)
    except Exception as e:                      # ECMWF olmazsa yalnız GFS ile devam
        print("ECMWF alınamadı:", e, flush=True)
        ec = None

    folder = run.strftime("%Y%m%d%H")
    tmpdir = os.path.join(a.out, folder + ".tmp")
    os.makedirs(tmpdir, exist_ok=True)

    # 120. saatten sonra aynı 3 saatlik dosya birkaç saate yazılır: her dosya bir kez üretilir
    groups = {}
    for h, cyc, lead in jobs:
        groups.setdefault((cyc, lead), []).append(h)

    def work(item):
        (cyc, lead), hs = item
        png = encode(*build_hour(cyc, lead, ec))
        for h in hs:
            with open(os.path.join(tmpdir, f"h{h:03d}.webp"), "wb") as f:
                f.write(png)
        return hs, len(png)

    t0, total = time.time(), 0
    with ThreadPoolExecutor(a.workers) as ex:
        for hs, n in ex.map(work, groups.items()):
            total += n * len(hs)
            print(f"  saat {','.join(str(h) for h in hs):>11}  {n/1024:6.0f} KB", flush=True)

    final = os.path.join(a.out, folder)
    if os.path.exists(final):
        shutil.rmtree(final)
    os.replace(tmpdir, final)
    meta = {"run": run.strftime("%Y-%m-%dT%H:00Z"), "start": start.strftime("%Y-%m-%dT%H:00:00Z"),
            "hours": len(jobs), "format": 3, "path": folder + "/",
            "source": "NOAA GFS 0.25° (kamu malı)" + (f" + ECMWF IFS açık veri (CC BY 4.0), koşu {ec.run:%Y-%m-%d %HZ}" if ec else "")}
    with open(os.path.join(a.out, "latest.json"), "w") as f:
        json.dump(meta, f)
    runs = sorted(d for d in os.listdir(a.out) if d.isdigit())
    for old in runs[: -a.keep]:
        shutil.rmtree(os.path.join(a.out, old), ignore_errors=True)
    print(f"Bitti: {len(jobs)} saat, {total/1e6:.1f} MB, {time.time()-t0:.0f} sn → {final}")


if __name__ == "__main__":
    main()
