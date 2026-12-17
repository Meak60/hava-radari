# Boran Hava Durumu – iOS (App Store) yayınlama rehberi

Mac gerekmez: derleme Codemagic'in bulut Mac'inde yapılır (`codemagic.yaml`, depo kökünde).

## Hazır olanlar
| Ne | Nerede |
|---|---|
| iOS projesi (paket kimliği `boran.hava.durumu`, sürüm 1.2.1, yalnız iPhone) | `radar-mobile/ios/` |
| İzin metinleri (konum, reklam izleme) — 10 dil | `ios/App/App/<dil>.lproj/InfoPlist.strings` |
| Şifreleme beyanı (her yüklemede soru çıkmaz) | `Info.plist` → `ITSAppUsesNonExemptEncryption = NO` |
| Bulut derleme ayarı | `codemagic.yaml` |
| Mağaza metinleri — 10 dil | `METINLER.md` |
| Ekran görüntüleri 1290×2796 — 10 dil | `ekranlar/<dil>/iphone-1..4.jpg` |
| Uygulama simgesi 1024×1024 | `ios/App/App/Assets.xcassets/AppIcon.appiconset/` |

## Sıra
1. **(Sen)** Apple Developer Program'a **birey** olarak kaydol ve öde. Mümkünse iPhone'daki *Apple Developer* uygulamasından yap. Ödemeyi kaydolduğun Apple Kimliği ile yap ve adının kimliğindekiyle aynı olmasına dikkat et. Para çekildiği halde üyelik açılmazsa tekrar ödeme yapma; developer.apple.com/contact üzerinden destek kaydı aç.
2. **(Birlikte)** App Store Connect → Uygulamalar → **+ Yeni Uygulama** bölümünü doldur:
   - Platform: iOS.
   - Ad: Boran Hava Durumu ve Radar.
   - Birincil dil: Türkçe.
   - Paket kimliği: `boran.hava.durumu`.
   - SKU: `boran-ios`.
   - Açıldıktan sonra *Uygulama Bilgileri → Apple Kimliği* sayısını `codemagic.yaml` içindeki `APP_STORE_APPLE_ID` satırına yaz.
3. **(Birlikte)** App Store Connect → Kullanıcılar ve Erişim → Entegrasyonlar → **App Store Connect API** bölümünden "App Manager" yetkili bir anahtar oluştur. `.p8` dosyasını yalnızca **sen** indir ve Codemagic'e sen yükle; bu dosya gizli bir anahtardır.
4. **(Sen)** codemagic.io'ya GitHub hesabınla gir ve bu depoyu ekle. Ardından Team → Integrations → Developer Portal bölümüne API anahtarını **boran_asc** adıyla ekle.
5. **(Birlikte)** AdMob'da iOS uygulaması oluştur (Boran Hava Durumu, iOS) ve bir "Alt banner" reklam birimi ekle. Çıkan iki kimliği `radar-app/config.js` → `iosAppId` / `iosBanner` alanlarına yaz. Derleme, `Info.plist` dosyasını otomatik günceller.
6. **(Codemagic)** "ios-appstore" iş akışını başlat. Derlenen uygulama TestFlight'a otomatik yüklenir.
7. **(Sen)** iPhone'da TestFlight uygulamasıyla dene.
8. **(Birlikte)** Mağaza sayfasını doldur (aşağıdaki cevaplar). Ardından **İncelemeye gönder**; son onay senin.

## App Store Connect form cevapları
- **Kategori:** Birincil *Hava Durumu (Weather)*, ikincil *Yardımcı Araçlar (Utilities)*.
- **Destek URL'si:** https://meak60.github.io/hava-radari/
- **Gizlilik politikası URL'si:** https://meak60.github.io/hava-radari/gizlilik.html
- **Telif hakkı:** `2026 <adın soyadın>`
- **Fiyat:** Ücretsiz. Uygulama içi satın alma yok.
- **Yaş derecelendirmesi:** Tüm sorulara "Hayır / Yok" → **4+**. Reklam içeriyor; reklamlar yaşa uygun kategorilerle sınırlandırılmalı (AdMob → Engelleme denetimleri).
- **Uygulama Gizliliği (App Privacy)** — veri **toplanıyor**. Toplayan, uygulamadaki Google AdMob SDK'sı:

  | Veri türü | Amaç | Kimliğe bağlı mı | İzleme (tracking) |
  |---|---|---|---|
  | Konum → **Yaklaşık konum** (IP'den) | Üçüncü taraf reklam | Hayır | Evet |
  | Tanımlayıcılar → **Cihaz kimliği** (IDFA) | Üçüncü taraf reklam | Hayır | Evet |
  | Kullanım verisi → **Ürün etkileşimi**, **Reklam verisi** | Üçüncü taraf reklam, Analiz | Hayır | Evet |
  | Tanılama → **Çökme verisi**, **Performans verisi** | Analiz | Hayır | Hayır |

  *Kesin konum* toplanmıyor: konum yalnızca telefonda tahmin göstermek için kullanılıyor ve hiçbir sunucuya gönderilmiyor.
- **İnceleme notu (App Review Information → Notes):**
  ```
  No login required. The app shows hourly weather forecast maps (NOAA GFS data). Location is used only on-device to center the map and to prepare the optional daily 07:30 precipitation notification (local notification, no server). The app shows a Google AdMob banner; EEA/UK users see Google's consent form, and the App Tracking Transparency prompt is shown before personalized ads.
  ```
- **Giriş bilgisi:** Gerek yok, "Oturum açma gerekmez" kutusunu işaretle.

## Sürüm güncellemek
`radar-mobile/ios/App/App.xcodeproj/project.pbxproj` → `MARKETING_VERSION` değerini artır. Derleme numarası Codemagic'te otomatik artar.
