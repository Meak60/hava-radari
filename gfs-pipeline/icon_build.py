"""DWD ICON-EU (açık veri, CC BY 4.0) → Türkiye ve çevresi için saatlik ince (≈7 km) bölge dosyaları.

Her saat için e{h:03d}.webp üretir (h: GFS dosyalarıyla aynı saat numarası, latest.json "start"tan itibaren).
Görüntü iki bloktan oluşur (REG_NI × REG_NJ, alt alta):
  1. blok  R: bulut (görünen; ince yüksek bulut düşük ağırlıklı)  G: yağış √mm/sa×50  B: kar 0/255
  2. blok  R: sıcaklık (°C+60)×2  G: rüzgar u (m/s)×2+128  B: rüzgar v (m/s)×2+128
  3. blok  R: dolu ihtimali %×2.55  G: CAPE (J/kg)/20  B: şimşek potansiyeli LPI×5
Dolu ihtimali kendi formülümüzdür (fırtına enerjisi CAPE, şimşek potansiyeli LPI, donma seviyesi,
yağış şiddeti); resmi uyarı değildir, "olasılık göstergesi"dir.
Kullanım: python icon_build.py <çıktı_klasörü> <GFS start ISO> <ilk_saat_no> <saat_sayısı>
"""
import io, json, re, sys, os, tempfile, urllib.request, datetime as dt
import numpy as np, eccodes
from PIL import Image

LO0, LA1, RES = 19.0, 45.0, 0.0625          # sol üst köşe (boylam, enlem)
REG_NI, REG_NJ = 481, 193                    # 19–49°D, 33–45°K
BASE = "https://opendata.dwd.de/weather/nwp/v1/m/icon-eu/p/"
UA = {"User-Agent": "boran-icon-build/1.0"}
HIGH_W = 0.4                                 # ince yüksek bulutun görünen bulut payı


def get(u):
    with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=180) as r:
        return r.read()


def values(data):
    tf = tempfile.NamedTemporaryFile(delete=False, suffix=".grib2"); tf.write(data); tf.close()
    with open(tf.name, "rb") as f:
        gid = eccodes.codes_grib_new_from_file(f)
        try:
            v = eccodes.codes_get_values(gid)
        finally:
            eccodes.codes_release(gid)
    try: os.unlink(tf.name)
    except OSError: pass
    return v


def field(var, run, step):
    return values(get(f"{BASE}{var}/r/{run:%Y-%m-%dT%H}%3A00/s/PT{step:03d}H00M.grib2"))


def latest_run():
    runs = re.findall(r'href="(\d{4}-\d\d-\d\dT\d\d)%3A00/"', get(BASE + "WW/r/").decode())
    for r in sorted(runs, reverse=True):
        run = dt.datetime.fromisoformat(r + ":00+00:00")
        if run.hour % 6:          # 03/09/15/21 koşuları yalnız 30 saat ileri gider
            continue
        try:   # son saatleri de yayınlanmış (tamamlanmış) koşu
            for v in ("WW", "TOT_PREC", "LPI_CON_MAX"):
                get(f"{BASE}{v}/r/{r}%3A00/s/PT078H00M.grib2")
            return run
        except Exception:
            continue
    raise SystemExit("ICON-EU koşusu bulunamadı")


def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def hail_prob(cape, lpi, fzl, prec):
    """Dolu ihtimali (0–90 %). Güçlü konveksiyon + şimşek potansiyeli + alçak donma seviyesi + yağış."""
    conv = sm(200, 1800, cape) ** 0.8
    light = sm(2, 20, lpi)
    fz = 1 - sm(3000, 4300, fzl)          # donma seviyesi alçaksa dolu erimeden yere iner
    rain = sm(0.3, 3, prec)
    return np.clip(100 * conv * (0.35 + 0.65 * light) * (0.3 + 0.7 * fz) * (0.25 + 0.75 * rain), 0, 90)


class Regrid:
    """ICON üçgen ızgarası → düzenli 0.0625° ızgara (en yakın hücre; boş pikseller komşudan doldurulur)."""
    def __init__(self, clat, clon):
        i = np.rint((LA1 - clat) / RES).astype(int)
        j = np.rint((clon - LO0) / RES).astype(int)
        m = (i >= 0) & (i < REG_NJ) & (j >= 0) & (j < REG_NI)
        self.sel, self.i, self.j = np.nonzero(m)[0], i[m], j[m]
        cnt = np.zeros((REG_NJ, REG_NI)); np.add.at(cnt, (self.i, self.j), 1)
        self.cnt = cnt

    def __call__(self, v):
        s = np.zeros((REG_NJ, REG_NI)); np.add.at(s, (self.i, self.j), v[self.sel])
        out = np.where(self.cnt > 0, s / np.maximum(self.cnt, 1), np.nan)
        for _ in range(4):                          # delikleri komşu ortalamasıyla doldur
            if not np.isnan(out).any(): break
            p = np.pad(out, 1, constant_values=np.nan)
            nb = np.stack([p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]])
            fill = np.nanmean(np.where(np.isnan(nb), np.nan, nb), axis=0)
            out = np.where(np.isnan(out), fill, out)
        return np.nan_to_num(out)


def main():
    outdir, start, h0, n = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
    os.makedirs(outdir, exist_ok=True)
    t0 = dt.datetime.fromisoformat(start.replace("Z", "+00:00"))
    run = latest_run()
    print("ICON-EU koşusu", run, flush=True)
    R = Regrid(field("CLAT", run, 0), field("CLON", run, 0))
    prev_tp = None
    made = []
    for h in range(h0, h0 + n):
        vt = t0 + dt.timedelta(hours=h)
        step = int((vt - run).total_seconds() // 3600)
        if step < 1 or step > 78:
            continue
        try:
            tp = field("TOT_PREC", run, step)
            tp0 = prev_tp if prev_tp is not None and prev_tp[0] == step - 1 else (step - 1, field("TOT_PREC", run, step - 1))
            prec = R(np.maximum(tp - tp0[1], 0))
            prev_tp = (step, tp)
            lo, mi, hi = (R(field(v, run, step)) / 100 for v in ("CLCL", "CLCM", "CLCH"))
            cloud = np.clip(np.maximum.reduce([lo, mi, HIGH_W * hi]), 0, 1)
            ww = R(field("WW", run, step))
            snow = ((ww >= 70) & (ww <= 79)) | (ww == 85) | (ww == 86)
            t2 = R(field("T_2M", run, step)) - 273.15
            u, v = R(field("U_10M", run, step)), R(field("V_10M", run, step))
            A = np.stack([np.round(cloud * 25) * 4 * 2.55,
                          np.where(prec < 0.05, 0, np.sqrt(prec) * 50),
                          snow * 255.0], axis=-1)
            B = np.stack([(t2 + 60) * 2, u * 2 + 128, v * 2 + 128], axis=-1)
            cape, lpi, fzl = R(field("CAPE_ML", run, step)), R(field("LPI_CON_MAX", run, step)), R(field("HZEROCL", run, step))
            hp = hail_prob(cape, lpi, fzl, prec)
            C = np.stack([hp * 2.55, cape / 20, lpi * 5], axis=-1)
            img = np.clip(np.rint(np.concatenate([A, B, C], axis=0)), 0, 255).astype(np.uint8)
            Image.fromarray(img, "RGB").save(f"{outdir}/e{h:03d}.webp", "WEBP", lossless=True, method=5)
            made.append(h)
            print(f"e{h:03d} ({vt:%d %H}Z)", flush=True)
        except Exception as e:      # saat henüz yayınlanmamış / indirilemedi: üretilenlerle devam
            print(f"e{h:03d} atlandı: {e}", flush=True)
            if made:
                break
    if not made:
        raise SystemExit("ICON-EU: hiç saat üretilemedi")
    json.dump(dict(lo0=LO0, la1=LA1, res=RES, ni=REG_NI, nj=REG_NJ, first=min(made), last=max(made),
                   run=run.isoformat(), source="DWD ICON-EU (CC BY 4.0)", blocks=3),
              open(f"{outdir}/region.json", "w"))


if __name__ == "__main__":
    main()
