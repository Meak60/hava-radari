"""App Store Connect metinleri (10 dil) → radar-mobile/app-store/METINLER.md
Ad / açıklama Play metinleriyle (store_texts.py) aynı; App Store'a özgü alt başlık ve anahtar kelimeler burada.
Kullanım: python tools/appstore_texts.py
"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from store_texts import T

# App Store Connect dil adları
ASC = {"tr": "Türkçe", "en": "English (U.S.)", "zh": "Chinese (Simplified)", "hi": "Hindi", "es": "Spanish (Mexico)",
       "ar": "Arabic", "fr": "French", "bn": "Bangla (listede yoksa atla)", "pt": "Portuguese (Brazil)", "ru": "Russian"}
SUB = {"tr": "Yağmur, kar ve rüzgar haritası", "en": "Rain, snow and wind map", "zh": "雨、雪和风的动画地图",
       "hi": "बारिश, बर्फ़ और हवा का नक्शा", "es": "Mapa de lluvia, nieve y viento", "ar": "خريطة المطر والثلج والرياح",
       "fr": "Carte pluie, neige et vent", "bn": "বৃষ্টি ও তুষারের মানচিত্র", "pt": "Mapa de chuva, neve e vento",
       "ru": "Карта дождя, снега и ветра"}
KW = {"tr": "hava,durumu,radar,yağmur,kar,rüzgar,tahmin,bulut,yağış,meteoroloji,saatlik,uydu,fırtına,sıcaklık",
      "en": "weather,radar,rain,snow,wind,forecast,clouds,precipitation,hourly,satellite,storm,temperature,map",
      "zh": "天气,雷达,下雨,下雪,风,预报,云,降水,逐小时,卫星,气温,地图",
      "hi": "मौसम,रडार,बारिश,बर्फ़,हवा,पूर्वानुमान,बादल,तापमान,नक्शा,उपग्रह",
      "es": "clima,radar,lluvia,nieve,viento,pronóstico,nubes,precipitación,satélite,temperatura,mapa",
      "ar": "طقس,رادار,مطر,ثلج,رياح,توقعات,سحب,أمطار,حرارة,خريطة,قمر صناعي",
      "fr": "météo,radar,pluie,neige,vent,prévisions,nuages,précipitations,satellite,température,carte",
      "bn": "আবহাওয়া,রাডার,বৃষ্টি,তুষার,বাতাস,পূর্বাভাস,মেঘ,তাপমাত্রা",
      "pt": "tempo,radar,chuva,neve,vento,previsão,nuvens,precipitação,satélite,temperatura,mapa",
      "ru": "погода,радар,дождь,снег,ветер,прогноз,облака,осадки,спутник,температура,карта"}

out = ["# Boran Hava Durumu – App Store Connect metinleri", "",
       "Her dil için: App Store Connect → Uygulama → (dil seçici) → alanlara kopyala-yapıştır.",
       "Ekran görüntüleri: `ekranlar/<dil>/iphone-1..4.jpg` (1290×2796, iPhone 6.9\" alanına).", ""]
for l, v in T.items():
    assert len(v["title"]) <= 30 and len(SUB[l]) <= 30 and len(KW[l]) <= 100 and len(v["short"]) <= 170, l
    out += [f"## {l} — {ASC[l]}", "",
            f"**Ad** ({len(v['title'])}/30)", "```", v["title"], "```",
            f"**Alt başlık** ({len(SUB[l])}/30)", "```", SUB[l], "```",
            f"**Tanıtım metni** ({len(v['short'])}/170)", "```", v["short"], "```",
            f"**Anahtar kelimeler** ({len(KW[l])}/100)", "```", KW[l], "```",
            "**Açıklama**", "```", v["full"].strip(), "```", ""]
p = os.path.join(os.path.dirname(__file__), "..", "radar-mobile", "app-store", "METINLER.md")
open(p, "w", encoding="utf-8", newline="\n").write("\n".join(out))
print("yazıldı:", os.path.normpath(p))
