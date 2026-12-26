"""DWD ICON-EU (açık veri, CC BY 4.0) → Türkiye ve çevresi için saatlik ince (≈7 km) bölge dosyaları (5 gün).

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

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ecmwf_open

# ECMWF ile birleştirme: Türkiye havalimanı ölçümleriyle karşılaştırmada sıcaklık ve yağışta ICON-EU tek başına,
# bulut ve rüzgarda ICON-EU ile ECMWF'nin ortalaması en isabetlisiydi.
EC_BOX = (176, 233, 72, 201)                 # 0.25° ızgarada 46°K–32°K, 18°D–50°D
EC_MIX = {"cloud": 0.5, "u": 0.5, "v": 0.5}

LO0, LA1, RES = 19.0, 45.0, 0.0625          # sol üst köşe (boylam, enlem)
REG_NI, REG_NJ = 481, 193                    # 19–49°D, 33–45°K
BASE = "https://opendata.dwd.de/weather/nwp/v1/m/icon-eu/p/"
UA = {"User-Agent": "boran-icon-build/1.0"}
HIGH_W = 0.4                                 # ince yüksek bulutun görünen bulut payı
HOURLY, MAX_STEP = 78, 120                   # 78. saate kadar saatlik dosya, sonrası 120. saate kadar 3 saatlik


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
    try:
        ec = ecmwf_open.EC.load(t0 + dt.timedelta(hours=h0), n, box=EC_BOX)
    except Exception as e:
        print("ECMWF alınamadı:", e, flush=True)
        ec = None
    # bölge ızgarası → ECMWF parçasındaki konum (çift doğrusal ara değer)
    yy = (90 - (LA1 - np.arange(REG_NJ) * RES)) / 0.25 - EC_BOX[0]
    xx = (LO0 + np.arange(REG_NI) * RES) / 0.25 - EC_BOX[2]
    Y, X = np.meshgrid(yy, xx, indexing="ij")
    Yi, Xi = np.floor(Y).astype(int), np.floor(X).astype(int)
    ty, tx = Y - Yi, X - Xi

    def to_reg(a):
        return (a[Yi, Xi] * (1 - tx) * (1 - ty) + a[Yi, Xi + 1] * tx * (1 - ty)
                + a[Yi + 1, Xi] * (1 - tx) * ty + a[Yi + 1, Xi + 1] * tx * ty)

    tps, cache = {}, {}

    def tp(step):
        if step not in tps:
            tps[step] = field("TOT_PREC", run, step)
        return tps[step]

    def arrays(step):
        """step saatindeki alanlar (yağış: önceki dosyadan bu yana saatlik ortalama)."""
        if step in cache:
            return cache[step]
        prev = step - (1 if step <= HOURLY else 3)
        prec = R(np.maximum(tp(step) - tp(prev), 0)) / (step - prev)
        lo, mi, hi = (R(field(v, run, step)) / 100 for v in ("CLCL", "CLCM", "CLCH"))
        cloud = np.clip(np.maximum.reduce([lo, mi, HIGH_W * hi]), 0, 1)
        ww = R(field("WW", run, step))
        snow = (((ww >= 70) & (ww <= 79)) | (ww == 85) | (ww == 86)).astype(float)
        t2 = R(field("T_2M", run, step)) - 273.15
        u, v = R(field("U_10M", run, step)), R(field("V_10M", run, step))
        cape, lpi, fzl = R(field("CAPE_ML", run, step)), R(field("LPI_CON_MAX", run, step)), R(field("HZEROCL", run, step))
        out = dict(cloud=cloud, prec=prec, snow=snow, t2=t2, u=u, v=v, cape=cape, lpi=lpi, fzl=fzl)
        cache[step] = out
        for k in [k for k in cache if k < step - 3]:
            del cache[k]
        return out

    made = []
    for h in range(h0, h0 + n):
        vt = t0 + dt.timedelta(hours=h)
        step = int((vt - run).total_seconds() // 3600)
        if step < 1 or step > MAX_STEP:
            continue
        try:
            if step <= HOURLY or step % 3 == 0:
                f = arrays(step)
            else:                      # 78. saatten sonra dosyalar 3 saatlik: aradaki saatler doğrusal ara değer
                a0, a1 = step - step % 3, step - step % 3 + 3
                F0, F1, w = arrays(a0), arrays(a1), (step % 3) / 3
                f = {k: (1 - w) * F0[k] + w * F1[k] for k in F0}
                f["prec"] = F1["prec"]                    # o aralığın saatlik ortalaması
                f["snow"] = np.where(w < 0.5, F0["snow"], F1["snow"])
            e = ec.at(vt) if ec else None
            if e is not None:
                f = dict(f)
                f["cloud"] = (1 - EC_MIX["cloud"]) * f["cloud"] + EC_MIX["cloud"] * to_reg(e["cloud"]) / 100
                f["u"] = (1 - EC_MIX["u"]) * f["u"] + EC_MIX["u"] * to_reg(e["u"])
                f["v"] = (1 - EC_MIX["v"]) * f["v"] + EC_MIX["v"] * to_reg(e["v"])
            cloud, prec = f["cloud"], f["prec"]
            A = np.stack([np.round(cloud * 25) * 4 * 2.55,
                          np.where(prec < 0.05, 0, np.sqrt(prec) * 50),
                          f["snow"] * 255.0], axis=-1)
            B = np.stack([(f["t2"] + 60) * 2, f["u"] * 2 + 128, f["v"] * 2 + 128], axis=-1)
            hp = hail_prob(f["cape"], f["lpi"], f["fzl"], prec)
            C = np.stack([hp * 2.55, f["cape"] / 20, f["lpi"] * 5], axis=-1)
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
                   run=run.isoformat(), blocks=3,
                   source="DWD ICON-EU (CC BY 4.0)" + (" + ECMWF açık veri (CC BY 4.0)" if ec else "")),
              open(f"{outdir}/region.json", "w"))


if __name__ == "__main__":
    main()
