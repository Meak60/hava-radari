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

## Yayına alma (ücretsiz): GitHub Actions + Cloudflare Pages
Program GitHub'da günde 4 kez çalışır, çıktıyı Cloudflare Pages'e yükler (`.github/workflows/gfs.yml`).

1. **Cloudflare** → sağ üstte profil → **My Profile → API Tokens → Create Token → Custom token**:
   - Permissions: `Account` · `Cloudflare Pages` · `Edit`
   - Account Resources: kendi hesabın → **Create Token** → anahtarı (cfut_...) kopyala. "Roll" eski anahtarı hemen geçersiz kılar.
   - **Account ID**: Workers & Pages sayfasının sağındaki "Account details" kutusunda (32 karakter, 0-9 ve a-f).
2. **GitHub** deposunda **Settings → Secrets and variables → Actions → New repository secret**:
   - `CLOUDFLARE_API_TOKEN` = 1. adımdaki anahtar
   - `CLOUDFLARE_ACCOUNT_ID` = Account ID
3. **Actions** sekmesi → "GFS verisi" → **Run workflow**. İlk çalıştırma Cloudflare'de `hava-radari`
   projesini kendisi oluşturur; adres `https://hava-radari.pages.dev` olur (ad doluysa sonuna ek alır,
   doğru adres Cloudflare → Workers & Pages → hava-radari sayfasında yazar).
4. Adres belli olunca:
   - GitHub → Variables → `DATA_PUBLIC_URL` = `https://<adres>/gfs/` (gereksiz çalışmaları önler)
   - `radar-app/config.js` → `WX_DATA_URL` = aynı adres; uygulamayı yeniden derle.

`_headers` dosyası CORS iznini (uygulamanın veriyi okuyabilmesi) ve önbellek sürelerini ayarlar.

## Maliyet
- GitHub Actions: herkese açık depoda ücretsiz ve sınırsız.
- Cloudflare Pages: kart gerekmez; ücretsiz planda trafik ve istek sınırsız, ayda 500 yükleme (bu iş ayda ~120).
