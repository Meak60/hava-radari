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
// Android ve iOS: gerçek kimlikler (AdMob uygulamaları "Boran Hava Durumu" Android / iOS).
// AdMob hesabı açılınca SADECE bu 4 satır kendi kimliklerinle değiştirilir (Android uygulama kimliği ~ işaretli,
// reklam birimi kimliği / işaretli). Derleme bu dosyadan okur; başka bir yere yazmak gerekmez.
window.WX_ADMOB = {
  androidAppId:  'ca-app-pub-5181790773409931~6996882984',
  androidBanner: 'ca-app-pub-5181790773409931/1069080529',
  iosAppId:      'ca-app-pub-5181790773409931~5753752379',   // iOS derlemesi (Codemagic) bunu Info.plist → GADApplicationIdentifier'a yazar
  iosBanner:     'ca-app-pub-5181790773409931/3750726368',
};

// Gizlilik politikası (Play Store'a da bu adres yazılır)
window.WX_PRIVACY_URL = 'https://meak60.github.io/hava-radari/gizlilik.html';
