"""Play Store görselleri: başlıklı telefon ekran görüntüleri (1080x1920), öne çıkan grafik (1024x500), simge (512)."""
import sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
shots, appdir, out = sys.argv[1], sys.argv[2], sys.argv[3]
F = "C:/Windows/Fonts/"
def font(sz, bold=True): return ImageFont.truetype(F + ("segoeuib.ttf" if bold else "segoeui.ttf"), sz)

def bg(w, h):
    im = Image.new("RGB", (w, h)); d = ImageDraw.Draw(im)
    for y in range(h):
        t = y / h
        d.line([(0, y), (w, y)], fill=(int(8 + 10 * t), int(36 + 30 * t), int(58 + 40 * t)))
    return im

def rounded(img, r):
    m = Image.new("L", img.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, *img.size], r, fill=255)
    img = img.convert("RGBA"); img.putalpha(m); return img

caps = [("shot1.png", "Yağmuru ve karı", "harita üzerinde saat saat görün"),
        ("shot2.png", "Dokunduğunuz yer için", "saatlik sıcaklık, yağış ve rüzgar"),
        ("shot3.png", "4 gün ileriye", "bulut ve yağış animasyonu"),
        ("shot4.png", "Kar pembe, yağmur mavi", "uydu haritasında tek bakışta")]
for i, (f, t1, t2) in enumerate(caps, 1):
    W, H = 1080, 1920
    im = bg(W, H); d = ImageDraw.Draw(im)
    d.text((W / 2, 95), t1, font=font(70), fill=(245, 197, 24), anchor="mm")
    d.text((W / 2, 180), t2, font=font(48, False), fill=(235, 242, 248), anchor="mm")
    sc = Image.open(os.path.join(shots, f)).convert("RGB")
    ph = 1640; pw = round(sc.width * ph / sc.height)
    sc = rounded(sc.resize((pw, ph), Image.LANCZOS), 40)
    x, y = (W - pw) // 2, 250
    sh = Image.new("RGBA", (pw + 60, ph + 60), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle([30, 30, pw + 30, ph + 30], 44, fill=(0, 0, 0, 150))
    im.paste(sh.filter(ImageFilter.GaussianBlur(18)), (x - 30, y - 18), sh.filter(ImageFilter.GaussianBlur(18)))
    im.paste(sc, (x, y), sc)
    im.save(os.path.join(out, f"ekran-{i}.png"))

# Öne çıkan grafik 1024x500
W, H = 1024, 500
im = bg(W, H)
sc = Image.open(os.path.join(shots, "shot1.png")).convert("RGB")
crop = sc.crop((0, 760, 900, 1700)).resize((620, 648), Image.LANCZOS)
im.paste(crop, (W - 620, -70))
fade = Image.new("L", (W, H), 0); fd = ImageDraw.Draw(fade)
for x in range(W):
    a = 255 if x < 404 else max(0, int(255 * (1 - (x - 404) / 190)))
    fd.line([(x, 0), (x, H)], fill=a)
im = Image.composite(bg(W, H), im, fade)
icon = Image.open(os.path.join(appdir, "icon-512.png")).convert("RGBA").resize((150, 150), Image.LANCZOS)
im.paste(icon, (60, 70), icon)
d = ImageDraw.Draw(im)
d.text((60, 250), "Hava Radarı", font=font(72), fill=(255, 255, 255))
d.text((62, 345), "Bulut · Yağmur · Kar · Rüzgar", font=font(34, False), fill=(245, 197, 24))
d.text((62, 395), "4 gün, saat saat, haritada", font=font(34, False), fill=(220, 232, 242))
im.save(os.path.join(out, "one-cikan-grafik.png"))

Image.open(os.path.join(appdir, "icon-512.png")).convert("RGBA").resize((512, 512)).save(os.path.join(out, "simge-512.png"))
print("ok")
