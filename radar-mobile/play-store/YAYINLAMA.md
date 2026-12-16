# Boran Hava Durumu – Google Play'e yayınlama

Uygulama tarafında her şey hazır: imzalı paket, reklam, gizlilik onay formu, gizlilik politikası,
lisans/atıf ekranı, mağaza metinleri ve görseller. Aşağıdakiler yalnızca **senin hesabınla** yapılabilen adımlar.

## 1. Google Play geliştirici hesabı
play.google.com/console → hesap aç (tek seferlik 25 $, kimlik doğrulama).
**Kişisel hesaplarda Google kuralı:** üretime (herkese açık) çıkmadan önce **en az 12 test kullanıcısıyla
14 gün kapalı test** zorunlu. Bu yüzden ilk yükleme "Kapalı test" kanalına yapılır.

## 2. Uygulamayı oluştur ve paketi yükle
- Uygulama oluştur → Ad: `Boran Hava Durumu ve Radar` · Dil: Türkçe · Uygulama · Ücretsiz
- Test ve yayın → Test → **Kapalı test** → Yeni sürüm → `HavaRadari-1.0.0.aab` dosyasını yükle
- "Play Uygulama İmzalama" önerisini **kabul et** (Google'ın önerdiği ayar).
- Test kullanıcıları: 12+ Gmail adresi içeren bir liste (arkadaşlar, aile).
- Mağaza metinleri, görseller ve tüm "Uygulama içeriği" formlarının cevapları: `MAGAZA-METINLERI.md`

## 3. AdMob (gerçek reklam geliri için)
1. admob.google.com → aynı Google hesabıyla kaydol, ödeme bilgilerini gir.
2. Uygulamalar → Uygulama ekle → Android → "Uygulama Google Play'de mi?" → (yayınlandıysa Evet, değilse Hayır) → ad: Boran Hava Durumu.
3. Reklam birimi ekle → **Banner** → ad: "Alt banner".
4. Gizlilik ve mesajlaşma → **GDPR** mesajı oluştur (Avrupa kullanıcıları için onay formu; uygulama zaten bunu gösteriyor).
5. Verilen iki kimliği bana yaz (ya da kendin `radar-app/config.js` içinde değiştir):
   - Uygulama kimliği: `ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY`
   - Banner reklam birimi kimliği: `ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ`
   Ben yeni paketi (sürüm 1.0.1) derleyip hazırlarım; sen Play Console'a yüklersin.
6. **app-ads.txt:** AdMob'un uygulamayı doğrulaması için `meak60.github.io/app-ads.txt` adresinde bir dosya gerekir.
   GitHub'da adı tam olarak `Meak60.github.io` olan boş, herkese açık bir depo oluştur ve bana söyle; dosyayı ben yüklerim.

**Kendi reklamına asla tıklama** ve tıklatma — AdMob hesabı kapatılır. Kendi telefonunda denerken sorun olmaması için
AdMob → Ayarlar → Test cihazları'na telefonunu ekleyebilirsin.

## 4. İmza anahtarı — ÇOK ÖNEMLİ
`radar-mobile/imza/` klasörü (upload-key.jks + OKU-BENI.txt içindeki şifre) güncellemeler için gerekir.
**İki ayrı yere yedekle** (USB + Google Drive). GitHub'a gitmez.

## 5. Güncelleme yayınlamak (sonraki sürümler)
`radar-mobile/android/app/build.gradle` → `versionCode` 1 artır, `versionName` değiştir, sonra:
```powershell
cd radar-mobile; npx cap sync android; cd android; .\gradlew.bat bundleRelease
```
Çıktı: `android/app/build/outputs/bundle/release/app-release.aab`

## Telif / lisans durumu (özet)
| Bileşen | Lisans | Ticari + reklamlı kullanım |
|---|---|---|
| Hava tahmini: NOAA GFS | ABD kamu malı | Serbest (atıf uygulamada) |
| Uydu/gece haritası: NASA GIBS | NASA görüntüleri, telif yok | Serbest; NASA'nın desteklediği izlenimi verilmez (uygulamada yazılı) |
| Ülke sınırları: Natural Earth | Kamu malı | Serbest |
| Yer adları: GeoNames | CC BY 4.0 | Serbest, atıf şartı (haritada ve Hakkında ekranında var) |
| Leaflet | BSD-2 | Serbest, lisans metni Hakkında ekranında |
| Capacitor, AdMob eklentisi | MIT | Serbest |
| Simge ve tasarım | Bu proje için özgün | — |
| Hava simgeleri | Telefonun kendi emoji yazı tipi (uygulamaya gömülü değil) | — |
| RainViewer / EUMETSAT ("Güncel" sekmesi) | Ticari kullanıma kapalı | **Kapalı** (`WX_OBS = false`) |
| Open-Meteo, Esri, OpenStreetMap, Nominatim | — | **Kullanılmıyor** |
