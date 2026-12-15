"""GeoNames cities5000 ve Natural Earth sınır çizgilerinden uygulamanın
küçük veri dosyalarını üretir: radar-app/places.json, radar-app/borders.json
Kullanım: python -I build_geodata.py <cities5000.zip> <ne_50m_admin_0_boundary_lines_land.zip> <radar-app klasörü>
"""
import sys, zipfile, io, json, struct, os

cz, nz, out = sys.argv[1:4]

# ---- Yer adları ----
rows = []
with zipfile.ZipFile(cz) as z:
    with z.open("cities5000.txt") as f:
        for line in io.TextIOWrapper(f, encoding="utf-8"):
            p = line.rstrip("\n").split("\t")
            name, lat, lon, fcode, cc, pop = p[1], float(p[4]), float(p[5]), p[7], p[8], int(p[14] or 0)
            if fcode in ("PPLX", "PPLH", "PPLQ", "PPLW"):  # mahalle / tarihi / terk edilmiş
                continue
            near = 30 <= lat <= 48 and 18 <= lon <= 52  # Türkiye ve çevresi: hepsi
            if near or pop >= 40000:
                rows.append([name, round(lat, 3), round(lon, 3), pop])
rows.sort(key=lambda r: -r[3])
with open(os.path.join(out, "places.json"), "w", encoding="utf-8") as f:
    json.dump(rows, f, ensure_ascii=False, separators=(",", ":"))
print("places", len(rows), os.path.getsize(os.path.join(out, "places.json")))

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
