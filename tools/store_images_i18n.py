"""Play Store görselleri, 10 dil: her dil için 4 başlıklı ekran görüntüsü (1080x1920) ve öne çıkan grafik (1024x500).
Yazılar Edge (headless) ile çizilir; böylece Arapça, Hintçe, Bengalce ve Çince doğru görünür.
Kullanım: python store_images_i18n.py <ekran görüntüleri kökü: <kök>/<dil>/shot1..4.png> <radar-app klasörü> <çıktı: play-store/diller>
"""
import os, sys, subprocess, tempfile, pathlib
sys.path.insert(0, os.path.dirname(__file__))
from store_texts import T

shots_root, appdir, out = (os.path.abspath(a) for a in sys.argv[1:4])
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
NAME = {"ar": "بوران", "ru": "Боран"}
SUB = {"tr": "Hava Durumu ve Radar", "en": "Weather & Radar", "zh": "天气与雷达", "hi": "मौसम और रडार", "es": "Tiempo y Radar",
       "ar": "الطقس والرادار", "fr": "Météo et Radar", "bn": "আবহাওয়া ও রাডার", "pt": "Clima e Radar", "ru": "Погода и радар"}
WORDS = {"tr": "Bulut · Yağmur · Kar · Rüzgar", "en": "Clouds · Rain · Snow · Wind", "zh": "云 · 雨 · 雪 · 风",
         "hi": "बादल · बारिश · बर्फ़ · हवा", "es": "Nubes · Lluvia · Nieve · Viento", "ar": "سحب · مطر · ثلج · رياح",
         "fr": "Nuages · Pluie · Neige · Vent", "bn": "মেঘ · বৃষ্টি · তুষার · বাতাস", "pt": "Nuvens · Chuva · Neve · Vento",
         "ru": "Облака · Дождь · Снег · Ветер"}
FONT = "'Segoe UI', 'Nirmala UI', 'Microsoft YaHei', Arial, sans-serif"
BG = "linear-gradient(180deg, rgb(8,36,58), rgb(18,66,98))"
uri = lambda p: pathlib.Path(p).as_uri()

def shoot(html, w, h, dest):
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8") as f:
        f.write(html); src = f.name
    subprocess.run([EDGE, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                    f"--window-size={w},{h}", f"--screenshot={dest}", "--allow-file-access-from-files",
                    "--virtual-time-budget=3000", uri(src)], check=True, capture_output=True, timeout=120)
    os.unlink(src)

def screen_html(lang, t1, t2, shot):
    return f"""<!DOCTYPE html><html lang="{lang}" dir="{'rtl' if lang == 'ar' else 'ltr'}"><meta charset="utf-8"><style>
html,body{{margin:0;width:1080px;height:1920px;overflow:hidden;background:{BG};font-family:{FONT};text-align:center}}
h1{{margin:52px 40px 0;font-size:68px;line-height:1.15;color:rgb(245,197,24);font-weight:700;white-space:nowrap}}
h2{{margin:14px 40px 0;font-size:46px;line-height:1.2;color:rgb(235,242,248);font-weight:400;white-space:nowrap}}
.ph{{position:absolute;left:50%;top:250px;width:824px;height:1640px;transform:translateX(-50%);border-radius:40px;
     overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,.6)}}
.ph img{{width:824px;display:block}}
</style><h1>{t1}</h1><h2>{t2}</h2><div class="ph"><img src="{uri(shot)}"></div></html>"""

def feature_html(lang, shot, icon):
    rtl = lang == "ar"
    side = "left" if rtl else "right"
    fade = "to right" if not rtl else "to left"
    return f"""<!DOCTYPE html><html lang="{lang}" dir="{'rtl' if rtl else 'ltr'}"><meta charset="utf-8"><style>
html,body{{margin:0;width:1024px;height:500px;overflow:hidden;background:{BG};font-family:{FONT};position:relative}}
.shot{{position:absolute;{side}:0;top:0;width:620px;height:500px;background:url("{uri(shot)}") 0 -150px/620px auto no-repeat;
      -webkit-mask-image:linear-gradient({fade}, transparent 0, #000 190px)}}
.txt{{position:absolute;{'right' if rtl else 'left'}:60px;top:62px;width:470px}}
.txt img{{width:150px;height:150px;display:block}}
b{{display:block;margin-top:14px;font-size:88px;line-height:1.05;color:#fff}}
i{{display:block;font-style:normal;margin-top:16px;font-size:36px;font-weight:700;color:rgb(245,197,24);white-space:nowrap}}
s{{display:block;text-decoration:none;margin-top:10px;font-size:28px;color:rgb(220,232,242);white-space:nowrap}}
</style><div class="shot"></div><div class="txt"><img src="{uri(icon)}"><b>{NAME.get(lang, 'Boran')}</b><i>{SUB[lang]}</i><s>{WORDS[lang]}</s></div></html>"""

icon = os.path.join(appdir, "icon-512.png")
for lang, v in T.items():
    d = os.path.join(out, lang); os.makedirs(d, exist_ok=True)
    src = os.path.join(shots_root, lang)
    for i, (t1, t2) in enumerate(v["caps"], 1):
        shoot(screen_html(lang, t1, t2, os.path.join(src, f"shot{i}.png")), 1080, 1920, os.path.join(d, f"ekran-{i}.png"))
    shoot(feature_html(lang, os.path.join(src, "shot1.png"), icon), 1024, 500, os.path.join(d, "one-cikan-grafik.png"))
    print(lang, "tamam", flush=True)
