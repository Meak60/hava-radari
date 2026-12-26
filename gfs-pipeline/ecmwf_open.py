"""ECMWF IFS açık veri (CC BY 4.0) → GFS ile birleştirilecek saatlik alanlar.

ECMWF'nin herkese açık 0.25° tahmini (00 ve 12 UTC koşuları) 144. saate kadar 3 saatlik,
sonrası 6 saatlik dosyalar verir. Bu modül gereken alanları indirir, GFS ile aynı 0.5° ızgaraya
indirger ve istenen her saat için zamanda ara değer (doğrusal) üretir.
Kaynak adı uygulamada yazılır: "ECMWF açık veri (CC BY 4.0)".
"""
import datetime as dt, json, threading, time, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import eccodes

MIRRORS = ["https://storage.googleapis.com/ecmwf-open-data/", "https://data.ecmwf.int/forecasts/"]
UA = {"User-Agent": "boran-ecmwf-build/1.0"}
PARAMS = ["lcc", "mcc", "hcc", "2t", "2d", "10u", "10v", "10fg", "tp", "ptype"]
ECC = threading.Lock()
H = 3600


def _get(path, rng=None, tries=4):
    err = None
    for k in range(tries):
        for base in MIRRORS:
            try:
                hd = dict(UA, **({"Range": f"bytes={rng[0]}-{rng[1]}"} if rng else {}))
                with urllib.request.urlopen(urllib.request.Request(base + path, headers=hd), timeout=90) as r:
                    b = r.read()
                if b:
                    return b
            except urllib.error.HTTPError as e:
                err = e
                if e.code == 404 and base == MIRRORS[-1]:
                    return None
            except Exception as e:
                err = e
        time.sleep(2 * (k + 1))
    raise RuntimeError(f"ECMWF {path}: {err}")


def _name(run, step):
    return f"{run:%Y%m%d}/{run:%H}z/ifs/0p25/oper/{run:%Y%m%d%H}0000-{step}h-oper-fc"


def steps_of(last):
    s = list(range(0, min(last, 144) + 1, 3))
    return s + list(range(150, last + 1, 6))


def _down2(a):
    """0.25° → 0.5° (GFS ile aynı; kutup satırları korunur)."""
    b = 0.5 * (a + np.roll(a, -1, axis=1))[:, ::2]
    c = np.empty((361, 720), dtype=np.float32)
    c[0], c[-1] = b[0], b[-1]
    c[1:-1] = 0.25 * b[1:718:2] + 0.5 * b[2:719:2] + 0.25 * b[3:720:2]
    return c


def _step_fields(run, step, box=None):
    name = _name(run, step)
    idx = [json.loads(l) for l in _get(name + ".index").decode().splitlines() if l.strip()]
    out = {}
    for p in PARAMS:
        m = next((d for d in idx if d.get("param") == p and d.get("levtype") == "sfc"), None)
        if not m:
            continue
        data = _get(name + ".grib2", (m["_offset"], m["_offset"] + m["_length"] - 1))
        with ECC:
            gid = eccodes.codes_new_from_message(data)
            try:
                ni, nj = eccodes.codes_get(gid, "Ni"), eccodes.codes_get(gid, "Nj")
                lo0 = eccodes.codes_get(gid, "longitudeOfFirstGridPointInDegrees")
                v = eccodes.codes_get_values(gid).reshape(nj, ni)
            finally:
                eccodes.codes_release(gid)
        if ni != 1440 or nj != 721:
            continue
        v = np.roll(v, -int(round(((lo0 % 360) / 0.25))) % 1440, axis=1) if lo0 % 360 else v   # 0° boylamdan başlat
        if p == "ptype":    # kategori: ortalama alınmaz, kar payına çevrilir
            v = np.select([np.isin(v, (5, 6)), v == 7], [1.0, 0.5], 0.0)
        out[p] = _down2(v) if box is None else v[box[0]:box[1], box[2]:box[3]].astype(np.float32)
    return out


class EC:
    """at(t) → 0.5° alanlar sözlüğü (bulut %, yağış mm/sa, kar payı, sıcaklık °C, u, v, hamle, nem %), ya da None."""

    def __init__(self, run, fields):
        self.run, self.f = run, fields
        self.steps = sorted(fields)

    @classmethod
    def load(cls, start, hours, workers=6, box=None):
        # box: (satır0, satır1, sütun0, sütun1) verilirse 0.25° ızgaranın o parçası tutulur (bölge dosyaları için)
        end = start + dt.timedelta(hours=hours)
        run = None
        # son saat için gereken adım: koşu başından en çok 240 saat (dosya varsa)
        now = dt.datetime.now(dt.timezone.utc)
        r = now.replace(minute=0, second=0, microsecond=0)
        r = r.replace(hour=r.hour - r.hour % 12)
        for _ in range(6):
            last = min(240, int((end - r).total_seconds() // H) + 6)
            last = last - last % 6
            try:
                if _get(_name(r, last) + ".index", tries=1):
                    run = r
                    break
            except Exception:
                pass
            r -= dt.timedelta(hours=12)
        if run is None:
            print("ECMWF: uygun koşu yok, yalnız GFS kullanılacak", flush=True)
            return None
        first = max(0, int((start - run).total_seconds() // H))
        st = [s for s in steps_of(last) if s >= first - 6]
        t0 = time.time()
        with ThreadPoolExecutor(workers) as ex:
            res = dict(zip(st, ex.map(lambda s: _step_fields(run, s, box), st)))
        res = {s: v for s, v in res.items() if len(v) >= 8}
        print(f"ECMWF koşusu {run:%Y-%m-%d %HZ}: {len(res)} adım, {time.time()-t0:.0f} sn", flush=True)
        return cls(run, res) if len(res) >= 2 else None

    def at(self, t):
        s = (t - self.run).total_seconds() / H
        st = self.steps
        if s <= st[0] or s > st[-1]:
            return None
        k = next(i for i in range(1, len(st)) if st[i] >= s)
        a, b = st[k - 1], st[k]
        w = (s - a) / (b - a)
        A, B = self.f[a], self.f[b]
        L = lambda p: (1 - w) * A[p] + w * B[p]
        cloud = np.maximum.reduce([L("lcc"), L("mcc"), 0.4 * L("hcc")]) * 100
        tp = np.maximum(B["tp"] - A["tp"], 0) * 1000 / (b - a)        # m birikim → mm/sa (aralık ortalaması)
        t2, d2 = L("2t") - 273.15, L("2d") - 273.15
        es = lambda x: np.exp(17.625 * x / (243.04 + x))
        rh = np.clip(100 * es(d2) / es(t2), 0, 100)
        g = L("10fg") if "10fg" in A and "10fg" in B else None
        sn = L("ptype") if "ptype" in A and "ptype" in B else np.zeros_like(t2)
        return dict(cloud=cloud, prec=tp, snow=sn, tmp=t2, u=L("10u"), v=L("10v"), gust=g, rh=rh)
