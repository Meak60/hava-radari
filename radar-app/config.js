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

// ── Reklam (AdMob) ── Sadece Android/iOS uygulamasında çalışır; web sürümünde reklam yok.
// Android: gerçek kimlikler (AdMob uygulaması "Boran Hava Durumu"). iOS: hâlâ Google'ın DENEME kimlikleri.
// AdMob hesabı açılınca SADECE bu 4 satır kendi kimliklerinle değiştirilir (Android uygulama kimliği ~ işaretli,
// reklam birimi kimliği / işaretli). Derleme bu dosyadan okur; başka bir yere yazmak gerekmez.
window.WX_ADMOB = {
  androidAppId:  'ca-app-pub-5181790773409931~6996882984',
  androidBanner: 'ca-app-pub-5181790773409931/1069080529',
  iosAppId:      'ca-app-pub-3940256099942544~1458002511',   // iOS'ta ayrıca ios/App/App/Info.plist → GADApplicationIdentifier
  iosBanner:     'ca-app-pub-3940256099942544/2934735716',
};

// Gizlilik politikası (Play Store'a da bu adres yazılır)
window.WX_PRIVACY_URL = 'https://meak60.github.io/hava-radari/gizlilik.html';
