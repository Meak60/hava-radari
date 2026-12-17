# Boran Hava Durumu – Android ve iOS

Uygulamanın web kodu `../radar-app` klasöründe; bu klasör onu Android ve iOS uygulamasına saran Capacitor projesi.
Web kodunda değişiklik yaptıktan sonra: `npx cap sync`

## Android

### Telefona hemen kur (test)
1. `HavaRadari.apk` dosyasını telefona gönder (USB, Google Drive, WhatsApp'ta kendine vb.).
2. Telefonda dosyaya dokun → "Bilinmeyen kaynaklardan yüklemeye izin ver" → Yükle.
3. İlk açılışta konum izni sorulur; "Uygulamayı kullanırken" seç.

### Yeniden derlemek
```powershell
cd radar-mobile\android
.\gradlew.bat assembleDebug
```
Çıktı: `android\app\build\outputs\apk\debug\app-debug.apk`
(JAVA_HOME = `C:\Program Files\Android\Android Studio\jbr`. Windows'ta uzun klasör yollarında Gradle hata verirse klasörü kısa bir yola taşı.)

Ya da Android Studio ile: `npx cap open android` → Run ▶.

### Google Play'e yüklemek
Hazır: `play-store/HavaRadari-1.0.0.aab` (imzalı). Adımlar, mağaza metinleri, görseller ve form cevapları:
`play-store/YAYINLAMA.md` ve `play-store/MAGAZA-METINLERI.md`.
İmza anahtarı `imza/` klasöründe (Git'e girmez) — **yedekle**.

## iOS (iPhone)

iOS uygulaması **sadece Mac + Xcode** ile derlenebilir (Apple'ın kuralı). Proje hazır: `ios/` klasörü.

### Mac'in varsa
```bash
cd radar-mobile
npm install
npx cap sync ios      # Windows'ta yapılamayan son adım burada tamamlanır
npx cap open ios      # Xcode açılır
```
Xcode → Signing & Capabilities → Team olarak Apple ID'ni seç → iPhone'u kabloyla bağla → Run ▶.
Ücretsiz Apple ID ile kendi telefonuna 7 gün geçerli kurulum yapılır; App Store ve kalıcı kurulum için
Apple Developer Program (yıllık 99 $) gerekir.

### Mac'in yoksa
- Bulutta Mac kiralayan bir derleme servisi kullan (ör. Codemagic, GitHub Actions macOS, Ionic Appflow).
  Projeyi bir Git deposuna koyup bu servise bağlarsın; imzalama için yine Apple Developer hesabı gerekir.
- Ya da web sürümünü kullan: siteyi yayınla (bkz. `../radar-app/KURULUM.md`), Safari → Paylaş → **Ana Ekrana Ekle**.

## Ayarlar
- Uygulama kimliği (paket adı): `boran.hava.durumu` (Play Console'daki uygulamayla aynı) — değiştirilemez. Kod paketi (namespace) `io.github.meak60.havaradari` olarak kalır; kullanıcıya görünmez.
- Reklam kimlikleri: `../radar-app/config.js` → `WX_ADMOB`
- Uygulama adı: "Boran Hava Durumu" (ana ekranda "Boran")
- Konum izinleri: Android `AndroidManifest.xml`, iOS `Info.plist` (`NSLocationWhenInUseUsageDescription`)
- Simge ve açılış ekranı kaynakları: `assets/` → `npx capacitor-assets generate --android --ios`
