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

## Yayına alma (ücretsiz): GitHub Actions + GitHub Pages
Program GitHub'da günde 4 kez çalışır ve çıktıyı GitHub Pages'e yayınlar (`.github/workflows/gfs.yml`).

1. Depoda **Settings → Pages → Build and deployment → Source: "GitHub Actions"** seç.
2. **Actions → GFS verisi → Run workflow** (ya da `gfs-pipeline` içinde bir değişiklik yükle).
3. Veri adresi: `https://<kullanıcı>.github.io/<depo>/gfs/` → `radar-app/config.js` içindeki `WX_DATA_URL`.

GitHub Pages her dosyaya CORS izni verir; ayrıca ayar gerekmez. Sınır: ayda ~100 GB trafik (önerilen).

### Kendi alan adıyla Cloudflare Pages (sınırsız trafik)
Not: `*.pages.dev` adresleri Türkiye'de erişime kapalı; Cloudflare Pages ancak kendi alan adıyla kullanılabilir.
İş akışı, `CLOUDFLARE_API_TOKEN` ve `CLOUDFLARE_ACCOUNT_ID` gizli bilgileri varsa aynı veriyi Cloudflare Pages'teki
`hava-radari` projesine de yükler (başarısız olursa GitHub Pages yayını etkilenmez).
1. Cloudflare → API Tokens → Create Token → "Start with an Account policy" → `Cloudflare Pages` · `Edit` → anahtarı (cfut_...) kopyala. "Roll" eski anahtarı hemen geçersiz kılar.
2. GitHub → Settings → Secrets and variables → Actions → `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` (Workers & Pages sayfasındaki 32 karakter).
3. Cloudflare → Workers & Pages → hava-radari → Custom domains → kendi alan adın (ör. `veri.alanadin.com`).
4. `config.js` → `WX_DATA_URL = 'https://veri.alanadin.com/gfs/'`; GitHub Variables → `DATA_PUBLIC_URL` aynı adres.

## Maliyet
- GitHub Actions: herkese açık depoda ücretsiz ve sınırsız.
- GitHub Pages: ücretsiz; önerilen trafik ~100 GB/ay (günde yaklaşık 500-1.000 kullanıcı).
- Cloudflare Pages: kart gerekmez; trafik sınırsız, ayda 500 yükleme (bu iş ~120). Kendi alan adı gerekir (~10 $/yıl).
