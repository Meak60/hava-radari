"""GeoNames cities5000 ve Natural Earth sınır çizgilerinden uygulamanın
küçük veri dosyalarını üretir: radar-app/places.json, radar-app/borders.json
Kullanım: python -I build_geodata.py <cities5000.zip> <ne_50m_admin_0_boundary_lines_land.zip> <radar-app klasörü>
"""
import sys, zipfile, io, json, struct, os

cz, nz, out = sys.argv[1:4]

# ---- Yer adları (+ ülke kodu ve il/bölge adı) ----
TR_IL = ("Adana Adıyaman Afyonkarahisar Ağrı Aksaray Amasya Ankara Antalya Ardahan Artvin Aydın Balıkesir Bartın Batman "
         "Bayburt Bilecik Bingöl Bitlis Bolu Burdur Bursa Çanakkale Çankırı Çorum Denizli Diyarbakır Düzce Edirne Elazığ "
         "Erzincan Erzurum Eskişehir Gaziantep Giresun Gümüşhane Hakkari Hatay Iğdır Isparta İstanbul İzmir Kahramanmaraş "
         "Karabük Karaman Kars Kastamonu Kayseri Kırıkkale Kırklareli Kırşehir Kilis Kocaeli Konya Kütahya Malatya Manisa "
         "Mardin Mersin Muğla Muş Nevşehir Niğde Ordu Osmaniye Rize Sakarya Samsun Siirt Sinop Sivas Şanlıurfa Şırnak "
         "Tekirdağ Tokat Trabzon Tunceli Uşak Van Yalova Yozgat Zonguldak").split()
SEAT_IL = {"izmit": "Kocaeli", "adapazari": "Sakarya", "antakya": "Hatay", "afyon": "Afyonkarahisar", "maras": "Kahramanmaraş",
           "urfa": "Şanlıurfa", "icel": "Mersin", "kirikhan": None}
def fold(x):
    x = x.replace("İ", "i").replace("I", "ı").lower()
    for a, b in zip("ıişğüöçâî", "iisguocai"): x = x.replace(a, b)
    return x
IL_BY_FOLD = {fold(n): n for n in TR_IL}

all_rows, seats = [], {}
with zipfile.ZipFile(cz) as z:
    with z.open("cities5000.txt") as f:
        for line in io.TextIOWrapper(f, encoding="utf-8"):
            p = line.rstrip("\n").split("\t")
            name, lat, lon, fcode, cc, a1, pop = p[1], float(p[4]), float(p[5]), p[7], p[8], p[10], int(p[14] or 0)
            if fcode in ("PPLX", "PPLH", "PPLQ", "PPLW"):  # mahalle / tarihi / terk edilmiş
                continue
            if fcode in ("PPLA", "PPLC") or (fcode == "PPLA" and (cc, a1) not in seats):
                if fcode == "PPLA" or (cc, a1) not in seats: seats[(cc, a1)] = name
            all_rows.append((name, lat, lon, pop, cc, a1))

def admin_name(cc, a1):
    seat = seats.get((cc, a1), "")
    if cc != "TR": return seat
    f = fold(seat)
    if f in SEAT_IL and SEAT_IL[f]: return SEAT_IL[f]
    if f in IL_BY_FOLD: return IL_BY_FOLD[f]
    print("eşleşmeyen il merkezi:", a1, seat); return seat

countries, admins, rows = [], [], []
ci, ai = {}, {}
fix = {"Istanbul": "İstanbul", "Izmir": "İzmir", "Izmit": "İzmit", "Inegol": "İnegöl", "Iskenderun": "İskenderun"}
for name, lat, lon, pop, cc, a1 in all_rows:
    near = 30 <= lat <= 48 and 18 <= lon <= 52  # Türkiye ve çevresi: hepsi
    if not (near or pop >= 40000): continue
    an = admin_name(cc, a1)
    if cc not in ci: ci[cc] = len(countries); countries.append(cc)
    if an not in ai: ai[an] = len(admins); admins.append(an)
    rows.append([fix.get(name, name), round(lat, 3), round(lon, 3), pop, ci[cc], ai[an]])
rows.sort(key=lambda r: -r[3])
with open(os.path.join(out, "places.json"), "w", encoding="utf-8") as f:
    json.dump({"c": countries, "a": admins, "p": rows}, f, ensure_ascii=False, separators=(",", ":"))
tr_il = sorted({admins[r[5]] for r in rows if countries[r[4]] == "TR"})
print("places", len(rows), os.path.getsize(os.path.join(out, "places.json")), "TR il sayısı", len(tr_il))
print([n for n in tr_il if n not in TR_IL])

# ---- Sınırlar (shapefile, PolyLine) ----
lines = []
with zipfile.ZipFile(nz) as z:
    shp = [n for n in z.namelist() if n.endswith(".shp")][0]
    b = z.read(shp)
pos = 100
while pos < len(b):
    _, clen = struct.unpack(">ii", b[pos:pos + 8]); pos += 8
    rec = b[pos:pos + clen * 2]; pos += clen * 2
    st = struct.unpack("<i", rec[:4])[0]
    if st not in (3, 13, 23):
        continue
    nparts, npts = struct.unpack("<ii", rec[36:44])
    parts = list(struct.unpack("<%di" % nparts, rec[44:44 + 4 * nparts])) + [npts]
    o = 44 + 4 * nparts
    pts = struct.unpack("<%dd" % (2 * npts), rec[o:o + 16 * npts])
    for i in range(nparts):
        seg, last = [], None
        for k in range(parts[i], parts[i + 1]):
            q = [round(pts[2 * k + 1], 2), round(pts[2 * k], 2)]  # [lat, lon]
            if q != last:
                seg.append(q); last = q
        if len(seg) > 1:
            lines.append(seg)
with open(os.path.join(out, "borders.json"), "w") as f:
    json.dump(lines, f, separators=(",", ":"))
print("borders", len(lines), os.path.getsize(os.path.join(out, "borders.json")))
