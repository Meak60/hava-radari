"""App Store ekran görüntüleri, 10 dil: iPhone 6.9" (1290x2796), dil başına 5 başlıklı görsel (1.2.3: kamera ve şimşek eklendi).
Ham görüntülerin Android durum çubuğu ve alttaki reklam şeridi kırpılır (App Store'da başka platform arayüzü görünmemeli).
Kullanım: python store_images_ios.py <ham görüntü kökü: <kök>/<dil>/shot1..5.png> <çıktı: app-store/ekranlar>
"""
import os, sys, tempfile, pathlib, subprocess
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from store_texts import T

EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
FONT = "'Segoe UI', 'Nirmala UI', 'Microsoft YaHei', Arial, sans-serif"
BG = "linear-gradient(180deg, rgb(8,36,58), rgb(18,66,98))"

def shoot(page, w, h, dest):
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8") as f:
        f.write(page); src = f.name
    subprocess.run([EDGE, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                    f"--window-size={w},{h}", f"--screenshot={dest}", "--allow-file-access-from-files",
                    "--virtual-time-budget=3000", pathlib.Path(src).as_uri()], check=True, capture_output=True, timeout=120)
    os.unlink(src)

shots_root, out = (os.path.abspath(a) for a in sys.argv[1:3])
W, H = 1290, 2796
TOP, BOTTOM = 75, 2165          # 1080x2400 ham görüntüde: durum çubuğunun altı → reklam şeridinin üstü
uri = lambda p: pathlib.Path(p).as_uri()
tmp = tempfile.mkdtemp()

def html(lang, t1, t2, shot):
    return f"""<!DOCTYPE html><html lang="{lang}" dir="{'rtl' if lang == 'ar' else 'ltr'}"><meta charset="utf-8"><style>
html,body{{margin:0;width:{W}px;height:{H}px;overflow:hidden;background:{BG};font-family:{FONT};text-align:center}}
h1{{margin:120px 50px 0;font-size:84px;line-height:1.15;color:rgb(245,197,24);font-weight:700}}
h2{{margin:20px 50px 0;font-size:56px;line-height:1.2;color:rgb(235,242,248);font-weight:400}}
.ph{{position:absolute;left:50%;bottom:0;width:1110px;transform:translateX(-50%);border-radius:56px 56px 0 0;
     overflow:hidden;box-shadow:0 12px 50px rgba(0,0,0,.6)}}
.ph img{{width:1110px;display:block}}
</style><h1>{t1}</h1><h2>{t2}</h2><div class="ph"><img src="{uri(shot)}"></div></html>"""

NEW = {  # (kamera, şimşek)
    "tr": (("Canlı kameralar", "dünyanın dört bir yanından anlık görüntü"), ("Şimşek haritası", "yıldırımlar haritada anında")),
    "en": (("Live cameras", "see the sky right now, worldwide"), ("Lightning map", "strikes on the map in real time")),
    "zh": (("实时摄像头", "全球各地的实时画面"), ("闪电地图", "实时显示雷电位置")),
    "hi": (("लाइव कैमरे", "दुनिया भर से अभी का नज़ारा"), ("बिजली मानचित्र", "मानचित्र पर रियल-टाइम बिजली")),
    "es": (("Cámaras en directo", "mira el cielo ahora en todo el mundo"), ("Mapa de rayos", "rayos en el mapa en tiempo real")),
    "ar": (("كاميرات مباشرة", "شاهد السماء الآن حول العالم"), ("خريطة البرق", "البرق على الخريطة لحظة بلحظة")),
    "fr": (("Caméras en direct", "le ciel en ce moment, partout"), ("Carte des éclairs", "les éclairs en temps réel")),
    "bn": (("লাইভ ক্যামেরা", "বিশ্বজুড়ে এখনকার আকাশ"), ("বজ্রপাত মানচিত্র", "মানচিত্রে রিয়েল-টাইম বজ্রপাত")),
    "pt": (("Câmeras ao vivo", "veja o céu agora, no mundo todo"), ("Mapa de raios", "raios no mapa em tempo real")),
    "ru": (("Веб-камеры", "небо прямо сейчас по всему миру"), ("Карта молний", "молнии на карте в реальном времени")),
}
# ham görüntüler: shot1 konum kartı, shot2 yağmur haritası, shot3 kamera, shot4 şimşek, shot5 gece
for lang, v in T.items():
    d = os.path.join(out, lang); os.makedirs(d, exist_ok=True)
    for f in os.listdir(d):
        if f.startswith("iphone-"): os.remove(os.path.join(d, f))
    c = v["caps"]
    plan = [(2, c[0]), (3, NEW[lang][0]), (4, NEW[lang][1]), (1, c[1]), (5, c[3])]
    for i, (k, (t1, t2)) in enumerate(plan, 1):
        raw = Image.open(os.path.join(shots_root, lang, f"shot{k}.png")).convert("RGB")
        crop = os.path.join(tmp, f"{lang}{i}.png")
        raw.crop((0, TOP, raw.width, BOTTOM)).save(crop)
        dest = os.path.join(d, f"iphone-{i}.png")
        shoot(html(lang, t1, t2, crop), W, H, dest)
        Image.open(dest).convert("RGB").save(dest[:-4] + ".jpg", quality=88, optimize=True)   # alfa yok, küçük dosya
        os.remove(dest)
    print(lang, "tamam", flush=True)
