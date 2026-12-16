"""Uygulama simgesi: 4 mevsim (soldan sağa ilkbahar, yaz, sonbahar, kış).
Android (uyarlanabilir + eski), iOS, web ve mağaza simgelerini üretir.
Kullanım: python make_icon.py <proje kökü>
"""
import math, os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops

ROOT = sys.argv[1]
U = 40                    # 1 dp = 40 px (108 dp → 4320 px), sonra küçültülür
S = 108 * U

SEASONS = [  # (üst renk, alt renk)
    ((156, 222, 130), (52, 160, 90)),     # ilkbahar
    ((255, 214, 92), (255, 150, 40)),     # yaz
    ((246, 150, 70), (196, 70, 32)),      # sonbahar
    ((150, 215, 255), (54, 118, 214)),    # kış
]
X0, X1 = 18, 90                           # şeritlerin görünen alanı (dp); dışı uç renklerle uzar
SW = (X1 - X0) / 4

def vgrad(w, h, c1, c2):
    g = Image.new("RGB", (1, h))
    for y in range(h):
        t = y / (h - 1); g.putpixel((0, y), tuple(int(c1[k] + (c2[k] - c1[k]) * t) for k in range(3)))
    return g.resize((w, h))

def background():
    im = Image.new("RGB", (S, S))
    for i, (c1, c2) in enumerate(SEASONS):
        a = 0 if i == 0 else int((X0 + i * SW) * U)
        b = S if i == 3 else int((X0 + (i + 1) * SW) * U)
        im.paste(vgrad(b - a, S, c1, c2), (a, 0))
    d = ImageDraw.Draw(im, "RGBA")
    for i in range(1, 4):                 # ince ayırıcılar
        x = (X0 + i * SW) * U
        d.rectangle([x - U * .35, 0, x + U * .35, S], fill=(255, 255, 255, 110))
    # yumuşak parlaklık (üstten)
    hl = Image.new("L", (S, S), 0); hd = ImageDraw.Draw(hl)
    hd.ellipse([-S * .3, -S * .9, S * 1.3, S * .45], fill=60)
    hl = hl.filter(ImageFilter.GaussianBlur(U * 6))
    im = Image.composite(Image.new("RGB", (S, S), (255, 255, 255)), im, hl)
    return im

def cx(i): return (X0 + (i + .5) * SW) * U
CY = 54 * U
R = 7.4 * U                               # motif yarıçapı

def shadow_layer(fg):
    a = fg.getchannel("A").filter(ImageFilter.GaussianBlur(U * .9))
    sh = Image.new("RGBA", fg.size, (0, 0, 0, 0)); sh.putalpha(a.point(lambda v: int(v * .35)))
    out = Image.new("RGBA", fg.size, (0, 0, 0, 0)); out.alpha_composite(sh, (0, int(U * .6))); out.alpha_composite(fg)
    return out

def foreground():
    fg = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(fg)
    # İlkbahar: çiçek (5 yaprak)
    x, y = cx(0), CY
    for k in range(5):
        a = -math.pi / 2 + k * 2 * math.pi / 5
        px, py = x + math.cos(a) * R * .52, y + math.sin(a) * R * .52
        d.ellipse([px - R * .5, py - R * .5, px + R * .5, py + R * .5], fill=(255, 196, 222))
    for k in range(5):
        a = -math.pi / 2 + k * 2 * math.pi / 5
        px, py = x + math.cos(a) * R * .52, y + math.sin(a) * R * .52
        d.ellipse([px - R * .3, py - R * .3, px + R * .3, py + R * .3], fill=(255, 168, 204))
    d.ellipse([x - R * .3, y - R * .3, x + R * .3, y + R * .3], fill=(255, 214, 80))
    # Yaz: güneş
    x, y = cx(1), CY
    for k in range(10):
        a = k * 2 * math.pi / 10
        p = [(x + math.cos(a) * R * 1.0, y + math.sin(a) * R * 1.0),
             (x + math.cos(a + .2) * R * .62, y + math.sin(a + .2) * R * .62),
             (x + math.cos(a - .2) * R * .62, y + math.sin(a - .2) * R * .62)]
        d.polygon(p, fill=(255, 250, 225))
    d.ellipse([x - R * .6, y - R * .6, x + R * .6, y + R * .6], fill=(255, 250, 225))
    d.ellipse([x - R * .48, y - R * .48, x + R * .48, y + R * .48], fill=(255, 226, 120))
    # Sonbahar: yaprak
    x, y = cx(2), CY
    leaf = Image.new("RGBA", (int(R * 2.4), int(R * 2.4)), (0, 0, 0, 0)); ld = ImageDraw.Draw(leaf)
    w = leaf.width
    pts = []
    for k in range(60):
        t = k / 59 * math.pi
        pts.append((w / 2 + math.sin(t) * R * .62, w / 2 - math.cos(t) * R * 1.05))
    pts += [(w - px, py) for px, py in reversed(pts)]
    ld.polygon(pts, fill=(255, 236, 200))
    ld.line([(w / 2, w / 2 - R * .9), (w / 2, w / 2 + R * 1.15)], fill=(222, 120, 60), width=int(U * .9))
    for k in (-.45, -.05, .35):
        yy = w / 2 + k * R
        ld.line([(w / 2, yy), (w / 2 + R * .42, yy - R * .38)], fill=(222, 120, 60), width=int(U * .6))
        ld.line([(w / 2, yy), (w / 2 - R * .42, yy - R * .38)], fill=(222, 120, 60), width=int(U * .6))
    leaf = leaf.rotate(-28, resample=Image.BICUBIC)
    fg.alpha_composite(leaf, (int(x - leaf.width / 2), int(y - leaf.height / 2)))
    # Kış: kar tanesi
    x, y = cx(3), CY
    lw = int(U * 1.05)
    for k in range(6):
        a = k * math.pi / 3 - math.pi / 2
        ex, ey = x + math.cos(a) * R, y + math.sin(a) * R
        d.line([(x, y), (ex, ey)], fill="white", width=lw)
        for f in (.55, .8):
            bx, by = x + math.cos(a) * R * f, y + math.sin(a) * R * f
            for s in (1, -1):
                b = a + s * math.pi / 4
                d.line([(bx, by), (bx + math.cos(b) * R * .32, by + math.sin(b) * R * .32)], fill="white", width=lw)
    d.ellipse([x - U, y - U, x + U, y + U], fill="white")
    return shadow_layer(fg)

def rounded_mask(n, r):
    m = Image.new("L", (n * 4, n * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, n * 4 - 1, n * 4 - 1], r * 4, fill=255)
    return m.resize((n, n), Image.LANCZOS)

BG = background(); FG = foreground()
FULL = BG.convert("RGBA"); FULL.alpha_composite(FG)
# eski simge: görünür bölgeyi (18..90 dp) kırp
CROP = FULL.crop((int(16 * U), int(16 * U), int(92 * U), int(92 * U)))

def save(img, path, size, mask=None):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im = img.resize((size, size), Image.LANCZOS)
    if mask == "round":
        m = Image.new("L", (size * 4, size * 4), 0); ImageDraw.Draw(m).ellipse([0, 0, size * 4 - 1, size * 4 - 1], fill=255)
        im.putalpha(m.resize((size, size), Image.LANCZOS))
    elif mask == "rounded":
        im.putalpha(rounded_mask(size, size * .22))
    im.save(path)

res = os.path.join(ROOT, "radar-mobile/android/app/src/main/res")
for dpi, k in [("ldpi", .75), ("mdpi", 1), ("hdpi", 1.5), ("xhdpi", 2), ("xxhdpi", 3), ("xxxhdpi", 4)]:
    dd = os.path.join(res, "mipmap-" + dpi)
    save(BG.convert("RGBA"), os.path.join(dd, "ic_launcher_background.png"), int(108 * k))
    save(FG, os.path.join(dd, "ic_launcher_foreground.png"), int(108 * k))
    save(CROP, os.path.join(dd, "ic_launcher.png"), int(48 * k), "rounded")
    save(CROP, os.path.join(dd, "ic_launcher_round.png"), int(48 * k), "round")
xml = """<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
"""
for n in ("ic_launcher.xml", "ic_launcher_round.xml"):
    open(os.path.join(res, "mipmap-anydpi-v26", n), "w").write(xml)

# iOS (kare, saydamlıksız; köşeleri sistem yuvarlar)
CROP.convert("RGB").resize((1024, 1024), Image.LANCZOS).save(os.path.join(ROOT, "radar-mobile/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png"))
# Web
save(CROP, os.path.join(ROOT, "radar-app/icon-192.png"), 192, "rounded")
save(CROP, os.path.join(ROOT, "radar-app/icon-512.png"), 512, "rounded")
# Mağaza (512, kare; Play köşeleri kendisi yuvarlar)
CROP.convert("RGB").resize((512, 512), Image.LANCZOS).save(os.path.join(ROOT, "radar-mobile/play-store/simge-512.png"))
# Önizleme: daire, yuvarlak kare, kare maskeler
pv = Image.new("RGB", (3 * 300 + 80, 340), (236, 240, 245))
for i, m in enumerate(["round", "rounded", None]):
    t = CROP.resize((260, 260), Image.LANCZOS)
    if m == "round":
        mm = Image.new("L", (260, 260), 0); ImageDraw.Draw(mm).ellipse([0, 0, 259, 259], fill=255); t.putalpha(mm)
    elif m == "rounded":
        t.putalpha(rounded_mask(260, 57))
    pv.paste(t, (40 + i * 310, 40), t)
pv.save(os.path.join(ROOT, "radar-mobile/play-store/simge-onizleme.png"))
print("simgeler hazır")
