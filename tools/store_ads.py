"""Mağaza görselleri, reklam tarzı (1.2.5): renkli arka plan, büyük başlık, bilgi etiketleri, telefon çerçevesi, öne çıkan kart.
Konum ve yer adı görünmez (ham görüntüler bu şekilde çekilir). Yazılar Edge (headless) ile çizilir.
Kullanım: python store_ads.py <ham görüntü kökü: <kök>/<dil>/s1..s5.png> <dil[,dil...]> <iOS çıktı kökü> <Android çıktı kökü>
"""
import os, sys, tempfile, pathlib, subprocess
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from store_ads_texts import AD

EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
FONT = "'Segoe UI', 'Nirmala UI', 'Microsoft YaHei', 'Segoe UI Emoji', Arial, sans-serif"
TOP, BOTTOM = 128, 2335          # 1080x2400 ham görüntü: durum çubuğu ve alt çubuk kırpılır
uri = lambda p: pathlib.Path(p).as_uri()
THEME = [  # arka plan (üst, alt), vurgu rengi
    ("#0b2a5b", "#1667c9", "#ffd23f"),
    ("#0d1b3d", "#2b5fd9", "#5ee1ff"),
    ("#120c2e", "#4a2a8f", "#ffb547"),
    ("#06283d", "#0e8a9a", "#ffffff"),
    ("#3a1606", "#d1561c", "#ffe08a"),
]


def shoot(page, w, h, dest):
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8") as f:
        f.write(page); src = f.name
    subprocess.run([EDGE, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                    f"--window-size={w},{h}", f"--screenshot={dest}", "--allow-file-access-from-files",
                    "--virtual-time-budget=4000", uri(src)], check=True, capture_output=True, timeout=120)
    os.unlink(src)


def card_html(c, k):
    if c[0] == "notif":
        return f"""<div class="card notif"><div class="nh"><img src="{k['icon']}"><b>Boran</b><span>{c[1]}</span></div>
<div class="nt">{c[2]}</div><div class="ns">{c[3]}</div></div>"""
    if c[0] == "live":
        return f'<div class="card live"><i></i>{c[1]}</div>'
    return f'<div class="card">{c[1]}</div>'


def page(lang, i, W, H, shot, icon):
    a = AD[lang]; s = a["slides"][i]; bg1, bg2, ac = THEME[i]
    rtl = lang == "ar"
    u = W / 1290                                     # ölçek
    tall = H / W > 2
    ph_w = round(W * (0.80 if tall else 0.62))
    chips = "".join(f"<span>{c}</span>" for c in s["chips"])
    card = card_html(s["card"], {"icon": uri(icon)})
    return f"""<!DOCTYPE html><html lang="{lang}" dir="{'rtl' if rtl else 'ltr'}"><meta charset="utf-8"><style>
*{{box-sizing:border-box}}
html,body{{margin:0;width:{W}px;height:{H}px;overflow:hidden;font-family:{FONT};color:#fff;
  background:radial-gradient(circle at 80% 8%, rgba(255,255,255,.18), transparent 38%),
             radial-gradient(circle at 10% 60%, rgba(255,255,255,.10), transparent 40%),
             linear-gradient(170deg,{bg1} 0%,{bg2} 100%)}}
.wrap{{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding-top:{(64 if tall else 46)*u}px}}
.brand{{display:flex;justify-content:center;align-items:center;gap:{18*u}px;
  font-size:{36*u}px;font-weight:700;letter-spacing:{4*u}px;opacity:.92}}
.brand img{{width:{64*u}px;height:{64*u}px;border-radius:{16*u}px}}
h1{{margin:{(34 if tall else 22)*u}px {60*u}px 0;text-align:center;font-size:{(118 if tall else 104)*u}px;line-height:1.06;text-wrap:balance;
  font-weight:800;letter-spacing:-{1*u}px;text-shadow:0 {6*u}px {24*u}px rgba(0,0,0,.35)}}
h1 em{{font-style:normal;color:{ac}}}
h2{{margin:{22*u}px {70*u}px 0;text-align:center;font-size:{50*u}px;text-wrap:balance;
  line-height:1.25;font-weight:500;color:rgba(255,255,255,.9)}}
.chips{{margin:{(40 if tall else 28)*u}px {40*u}px 0;display:flex;justify-content:center;flex-wrap:wrap;gap:{18*u}px}}
.chips span{{background:rgba(255,255,255,.16);border:{2*u}px solid rgba(255,255,255,.35);border-radius:{60*u}px;
  padding:{14*u}px {30*u}px;font-size:{40*u}px;font-weight:600;white-space:nowrap}}
.phone{{position:relative;margin-top:{(60 if tall else 44)*u}px;width:{ph_w}px;padding:{22*u}px;flex:none;
  background:#0a0d12;border-radius:{100*u}px;box-shadow:0 {30*u}px {90*u}px rgba(0,0,0,.55), 0 0 0 {4*u}px rgba(255,255,255,.12)}}
.phone img{{width:100%;display:block;border-radius:{80*u}px}}
.card{{position:absolute;{'left' if rtl else 'right'}:-{70*u}px;top:{120*u}px;max-width:{W*0.66}px;white-space:nowrap;
  background:rgba(255,255,255,.97);color:#10203a;border-radius:{34*u}px;padding:{26*u}px {36*u}px;font-size:{46*u}px;font-weight:700;
  box-shadow:0 {20*u}px {60*u}px rgba(0,0,0,.45);transform:rotate({'2' if rtl else '-2'}deg)}}
.card.live{{display:flex;align-items:center;gap:{18*u}px;background:#e5243b;color:#fff;letter-spacing:{3*u}px}}
.card.live i{{width:{26*u}px;height:{26*u}px;border-radius:50%;background:#fff;box-shadow:0 0 0 {8*u}px rgba(255,255,255,.35)}}
.card.notif{{left:-{40*u}px;right:-{40*u}px;max-width:none;top:{70*u}px;white-space:normal;transform:none;padding:{30*u}px {38*u}px;
  background:rgba(250,252,255,.97);font-weight:400}}
.nh{{display:flex;align-items:center;gap:{16*u}px;font-size:{34*u}px;color:#55657a}}
.nh img{{width:{50*u}px;height:{50*u}px;border-radius:{12*u}px}} .nh b{{color:#10203a}} .nh span{{margin-{'right' if rtl else 'left'}:auto}}
.nt{{margin-top:{14*u}px;font-size:{46*u}px;font-weight:700;color:#10203a}}
.ns{{margin-top:{6*u}px;font-size:{38*u}px;color:#3d4d63}}
</style>
<div class="wrap"><div class="brand"><img src="{uri(icon)}">{a['brand']}</div>
<h1>{s['h']}</h1><h2>{s['s']}</h2>
<div class="chips">{chips}</div>
<div class="phone"><img src="{uri(shot)}">{card}</div></div>
</html>"""


def feature(lang, shot, icon):
    a = AD[lang]; rtl = lang == "ar"
    return f"""<!DOCTYPE html><html lang="{lang}" dir="{'rtl' if rtl else 'ltr'}"><meta charset="utf-8"><style>
html,body{{margin:0;width:1024px;height:500px;overflow:hidden;font-family:{FONT};color:#fff;background:#120c2e;position:relative}}
.bg{{position:absolute;inset:0;background:url("{uri(shot)}") center 38%/cover;filter:saturate(1.2)}}
.sh{{position:absolute;inset:0;background:linear-gradient({'270' if rtl else '90'}deg,rgba(10,8,30,.92) 0,rgba(10,8,30,.75) 45%,rgba(10,8,30,.05) 100%)}}
.t{{position:absolute;{'right' if rtl else 'left'}:56px;top:70px;width:600px}}
.t img{{width:96px;height:96px;border-radius:22px;display:block}}
b{{display:block;margin-top:18px;font-size:64px;line-height:1.05;font-weight:800}}
i{{display:block;font-style:normal;margin-top:14px;font-size:30px;color:#ffd23f;font-weight:700}}
s{{display:block;text-decoration:none;margin-top:12px;font-size:26px;color:rgba(255,255,255,.88)}}
</style><div class="bg"></div><div class="sh"></div>
<div class="t"><img src="{uri(icon)}"><b>{a['fh']}</b><i>{a['fs']}</i><s>{a['fw']}</s></div></html>"""


def main():
    raw_root, langs, ios_out, and_out = sys.argv[1], sys.argv[2].split(","), sys.argv[3], sys.argv[4]
    icon = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "radar-app", "icon-512.png"))
    tmp = tempfile.mkdtemp()
    for lang in langs:
        di, da = os.path.join(ios_out, lang), os.path.join(and_out, lang)
        os.makedirs(di, exist_ok=True); os.makedirs(da, exist_ok=True)
        for f in os.listdir(di):
            if f.startswith("iphone-"): os.remove(os.path.join(di, f))
        for f in os.listdir(da):
            if f.startswith("ekran-"): os.remove(os.path.join(da, f))
        for i in range(5):
            raw = Image.open(os.path.join(raw_root, lang, f"s{i+1}.png")).convert("RGB")
            crop = os.path.join(tmp, f"{lang}{i}.png"); raw.crop((0, TOP, raw.width, BOTTOM)).save(crop)
            for W, H, d, name in ((1290, 2796, di, f"iphone-{i+1}"), (1080, 1920, da, f"ekran-{i+1}")):
                dest = os.path.join(d, name + ".png")
                shoot(page(lang, i, W, H, crop, icon), W, H, dest)
                Image.open(dest).convert("RGB").save(dest[:-4] + ".jpg", quality=90, optimize=True)
                if name.startswith("iphone"): os.remove(dest)          # App Store: alfa kanalı olmayan jpg
                else: os.remove(dest[:-4] + ".jpg")                    # Play: png
        fe = os.path.join(tmp, f"{lang}f.png")
        Image.open(os.path.join(raw_root, lang, "s3.png")).convert("RGB").crop((0, 600, 1080, 1600)).save(fe)
        dest = os.path.join(da, "one-cikan-grafik.png")
        shoot(feature(lang, fe, icon), 1024, 500, dest)
        Image.open(dest).convert("RGB").save(dest)
        print(lang, "tamam", flush=True)


if __name__ == "__main__":
    main()
