// Tahmin verisinin adresi (gfs-pipeline çıktısının yayınlandığı yer).
// Yerel deneme için 'gfs/' yazılabilir (gfs-pipeline çıktısı radar-app/gfs içindeyse).
// Kendi alan adı Cloudflare Pages'e bağlanınca o adres yazılacak, ör.:
// window.WX_DATA_URL = 'https://veri.alanadin.com/gfs/';
window.WX_DATA_URL = 'https://meak60.github.io/hava-radari/gfs/';

// "Güncel" sekmesi (RainViewer radarı + EUMETSAT uydu görüntüsü). Bu servislerin ücretsiz koşulları
// ticari/reklamlı kullanıma izin vermiyor; sadece kişisel kullanımda ya da lisans alınca true yap.
window.WX_OBS = false;

// İsteğe bağlı: Esri (ArcGIS Location Platform) API anahtarı. Boşsa NASA uydu haritası kullanılır.
// Esri ücretsiz planı ayda 2 milyon harita parçası; aşılırsa ücretlendirir (tavan yok).
window.WX_ESRI_KEY = '';
