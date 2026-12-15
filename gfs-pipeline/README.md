# GFS veri hazırlama

Uygulamanın tahmin verisini (bulut, yağmur, kar, rüzgar, sıcaklık) NOAA'nın **GFS** modelinden üretir.
GFS verisi ABD kamu malıdır: ücretsizdir, ticari kullanım serbesttir, istek sınırı yoktur.
Kaynak olarak "NOAA GFS" yazılması önerilir (uygulamada haritanın köşesinde yazıyor).

## Nasıl çalışır
1. NOAA'nın AWS açık veri arşivinden (`noaa-gfs-bdp-pds`) en son model çalıştırmasını bulur.
2. Her saat için sadece gereken 6 alanı indirir (dosyanın tamamını değil, `.idx` ile bayt aralıklarını).
3. Dünyayı 720 × 542 piksellik kayıpsız bir WebP'ye yazar (biçim `gfs_build.py` başında anlatılıyor).
4. `latest.json` hangi klasörün güncel olduğunu söyler; uygulama önce bunu okur.

Bir tam çalıştırma 120 saat üretir (~30 MB), GitHub Actions'ta birkaç dakika sürer.

## Bilgisayarda denemek
```
pip install -r requirements.txt
python gfs_build.py --out ../radar-app/gfs --hours 40
```
Sonra `radar-app` klasörünü bir web sunucusuyla aç (`config.js` → `WX_DATA_URL = 'gfs/'`).
**Önemli:** APK/iOS derlemeden önce `radar-app/gfs` klasörünü sil; yoksa deneme verisi uygulamanın içine girer.

## Yayına alma (ücretsiz)
1. **Cloudflare** hesabı → R2 → bir kova (bucket) oluştur.
   - Kovaya herkese açık erişim ver (r2.dev adresi ya da kendi alan adın).
   - CORS kuralı ekle: `AllowedOrigins: ["*"]`, `AllowedMethods: ["GET", "HEAD"]`.
   - R2 → "Manage API tokens" → Object Read & Write yetkili bir anahtar oluştur.
2. **GitHub** hesabı → bu klasörleri (`gfs-pipeline`, `.github`) içeren bir depo oluştur.
   - Settings → Secrets and variables → Actions:
     - Secrets: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`
     - Variables: `DATA_PUBLIC_URL` = kovanın herkese açık adresi + `/gfs/`
   - Actions sekmesinden "GFS verisi" iş akışını bir kez elle çalıştır.
3. `radar-app/config.js` içindeki `WX_DATA_URL` değerini `DATA_PUBLIC_URL` ile aynı yap, uygulamayı yeniden derle.

## Maliyet
- GitHub Actions: herkese açık depoda ücretsiz; özel depoda ayda 2000 dakika ücretsiz (bu iş ayda ~600-800 dakika).
- Cloudflare R2: 10 GB depolama ve ayda 10 milyon okuma ücretsiz, dışarı veri aktarımı her zaman ücretsiz.
  Bir kullanıcı günde ~25-100 okuma yapar; ücretsiz sınır günde binlerce aktif kullanıcıya yeter.
