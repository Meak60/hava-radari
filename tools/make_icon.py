"""Uygulama simgesi: "Doğan güneş" — şafak renkli zemin, bulutun arkasından yükselen güneş.
Android (uyarlanabilir + eski), iOS, web ve mağaza simgelerini üretir.
Kullanım: python make_icon.py <proje kökü>
"""
import os, sys
from PIL import Image, ImageDraw, ImageFilter

ROOT = sys.argv[1]
S = 2160                      # 108 dp × 20 px
TOP, BOT = (255, 190, 130), (240, 110, 120)
SUN, CLOUD = (255, 236, 170), (255, 255, 255)

def background():
    g = Image.linear_gradient("L").resize((S, S))
    return Image.composite(Image.new("RGB", (S, S), BOT), Image.new("RGB", (S, S), TOP), g)

def cloud(d, cx, cy, s, fill):
    for dx, dy, r in [(-0.42, 0.10, 0.30), (-0.08, -0.12, 0.40), (0.33, 0.06, 0.30)]:
        d.ellipse([cx + (dx - r) * s, cy + (dy - r) * s, cx + (dx + r) * s, cy + (dy + r) * s], fill=fill)
    d.rounded_rectangle([cx - .72 * s, cy + .02 * s, cx + .63 * s, cy + .36 * s], int(.17 * s), fill=fill)

def foreground(k):
    """k: görünen alanın (72 dp) tuvale oranı — uyarlanabilir simgede güvenli bölgede kalsın diye küçültülür"""
    L = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    o = (1 - k) / 2 * S; u = k * S                     # görünen alan koordinatı → tuval
    P = lambda x, y: (o + (x + .065) * u, o + (y + .01) * u)   # bulut+güneş grubunu ortala
    x0, y0 = P(.40, .22); x1, y1 = P(.80, .62)
    d.ellipse([x0, y0, x1, y1], fill=SUN)
    cx, cy = P(.46, .58); cloud(d, cx, cy, .55 * u, CLOUD)
    sh = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    m = L.getchannel("A").filter(ImageFilter.GaussianBlur(S * .016)).point(lambda v: v * 55 // 255)
    sh.putalpha(m)
    out = Image.new("RGBA", (S, S), (0, 0, 0, 0)); out.alpha_composite(sh, (0, int(S * .012))); out.alpha_composite(L)
    return out

BG = background()
FG_ADAPT = foreground(66 / 108)          # uyarlanabilir: güvenli bölge (66 dp)
FULL = BG.convert("RGBA"); FULL.alpha_composite(foreground(1.0))   # eski/iOS/web: tüm alan

def rounded_mask(n, r):
    m = Image.new("L", (n * 4, n * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, n * 4 - 1, n * 4 - 1], r * 4, fill=255)
    return m.resize((n, n), Image.LANCZOS)

def save(img, path, size, mask=None):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im = img.resize((size, size), Image.LANCZOS).convert("RGBA")
    if mask == "round":
        m = Image.new("L", (size * 4, size * 4), 0); ImageDraw.Draw(m).ellipse([0, 0, size * 4 - 1, size * 4 - 1], fill=255)
        im.putalpha(m.resize((size, size), Image.LANCZOS))
    elif mask == "rounded":
        im.putalpha(rounded_mask(size, size * .225))
    im.save(path)

res = os.path.join(ROOT, "radar-mobile/android/app/src/main/res")
for dpi, k in [("ldpi", .75), ("mdpi", 1), ("hdpi", 1.5), ("xhdpi", 2), ("xxhdpi", 3), ("xxxhdpi", 4)]:
    dd = os.path.join(res, "mipmap-" + dpi)
    save(BG, os.path.join(dd, "ic_launcher_background.png"), int(108 * k))
    save(FG_ADAPT, os.path.join(dd, "ic_launcher_foreground.png"), int(108 * k))
    save(FULL, os.path.join(dd, "ic_launcher.png"), int(48 * k), "rounded")
    save(FULL, os.path.join(dd, "ic_launcher_round.png"), int(48 * k), "round")
xml = """<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
"""
for n in ("ic_launcher.xml", "ic_launcher_round.xml"):
    open(os.path.join(res, "mipmap-anydpi-v26", n), "w").write(xml)

FULL.convert("RGB").resize((1024, 1024), Image.LANCZOS).save(os.path.join(ROOT, "radar-mobile/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png"))
save(FULL, os.path.join(ROOT, "radar-app/icon-192.png"), 192, "rounded")
save(FULL, os.path.join(ROOT, "radar-app/icon-512.png"), 512, "rounded")
FULL.convert("RGB").resize((512, 512), Image.LANCZOS).save(os.path.join(ROOT, "radar-mobile/play-store/simge-512.png"))

# önizleme: uyarlanabilir simge daire/yuvarlak kare maskeleriyle + eski simge
ad = BG.convert("RGBA"); ad.alpha_composite(FG_ADAPT)
vis = ad.crop((int(S * 18 / 108), int(S * 18 / 108), int(S * 90 / 108), int(S * 90 / 108)))
pv = Image.new("RGB", (3 * 300 + 80, 340), (236, 240, 245))
for i, (src, m) in enumerate([(vis, "round"), (vis, "rounded"), (FULL, "rounded")]):
    t = src.resize((260, 260), Image.LANCZOS).convert("RGBA")
    if m == "round":
        mm = Image.new("L", (260, 260), 0); ImageDraw.Draw(mm).ellipse([0, 0, 259, 259], fill=255); t.putalpha(mm)
    else:
        t.putalpha(rounded_mask(260, 58))
    pv.paste(t, (40 + i * 310, 40), t)
pv.save(os.path.join(ROOT, "radar-mobile/play-store/simge-onizleme.png"))
print("simgeler hazır")
