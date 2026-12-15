# Hava Durumu Radarı – Telefona kurulum

Bu uygulama başka bir sitenin kopyası değil; kendi uygulaman. Veriyi şu ücretsiz kaynaklardan alır:

- **Güncel sekmesi (gerçek gözlem):** EUMETSAT MTG uydu bulutları (10 dk'da bir) + RainViewer yağış radarı (son 2 saat)
- **Bugün / Yarın / sonraki 2 gün (tahmin):** NOAA GFS (kamu malı, ücretsiz, ticari kullanım serbest; `gfs-pipeline` ile hazırlanan dosyalar) — bulut örtüsü, yağmur (mavi), kar (pembe), rüzgar (gri akış çizgileri); dokulu ve rüzgarla kayan görünüm
- **Şehir sıcaklıkları ve dokunulan nokta için saatlik tahmin:** aynı GFS dosyalarından
- **Harita:** Esri uydu görüntüsü + yer adları / OpenStreetMap
- **Yer adı:** OpenStreetMap Nominatim

## Dosyalar

| Dosya | Görevi |
|---|---|
| `index.html` | Arayüz |
| `app.js` | Harita, radar animasyonu, tahmin |
| `manifest.webmanifest`, `sw.js` | Telefona "uygulama" olarak kurulabilmesi (PWA) |
| `icon-192.png`, `icon-512.png`, `icon.svg` | Uygulama simgesi |

## Yol 1 – PWA olarak (en kolay, 5 dakika)

1. Klasörü ücretsiz bir HTTPS sunucusuna yükle. En kolayı: **https://app.netlify.com/drop** sayfasına `radar-app` klasörünü sürükle-bırak. (Alternatif: GitHub Pages.)
2. Sana verilen adresi telefonda **Chrome** ile aç.
3. Menü (⋮) → **Ana ekrana ekle / Uygulamayı yükle**.
   iPhone'da: Safari → Paylaş → **Ana Ekrana Ekle**.

Artık simgesi olan, tam ekran açılan bir uygulaman var.

## Yol 2 – Gerçek Android APK (Play Store'a da yüklenebilir)

Bilgisayarına hiçbir şey kurmadan:

1. Önce Yol 1'deki gibi siteyi yayınla.
2. **https://www.pwabuilder.com** adresine o linki yapıştır → **Package for stores** → **Android**.
3. İndirdiğin zip'in içindeki `.apk` dosyasını telefona atıp kur (Ayarlar'dan "bilinmeyen kaynaklar"a izin vermen gerekir). Zip'teki `.aab` dosyası Play Store yüklemesi içindir.

## Yol 3 – Capacitor ile (geliştirici yolu)

Bilgisayarda Node.js ve Android Studio gerekir (şu an Node.js ve Java kurulu değil):

```powershell
npm init -y
npm i @capacitor/core @capacitor/cli @capacitor/android
npx cap init Radar com.ornek.radar --web-dir=.
npx cap add android
npx cap open android
```

Android Studio açılınca **Build → Build APK(s)**. Konum için `android/app/src/main/AndroidManifest.xml` dosyasına
`ACCESS_COARSE_LOCATION` iznini ekle.

## Notlar

- Tahmin verisi, `gfs-pipeline/gfs_build.py` programının günde 4 kez ürettiği saatlik dosyalardan gelir (dünyanın tamamı, 0.5° bulut/yağış/kar, 1° rüzgar/sıcaklık, saat başına ~250 KB). Adres `config.js` içindeki `WX_DATA_URL` ile ayarlanır. İstek sınırı yoktur; ayrıntılar için `gfs-pipeline/README.md`.
- Uygulama yalnızca seçili günün saatlerini indirir (önce seçili saat), en fazla 36 saati bellekte tutar.
- Uygulamayı Play Store'da yayınlayacaksan isim/simgede başka bir markayı kullanma.
