// Puanlama isteği: uygulama birkaç kez kullanıldıktan sonra mağazanın kendi
// "yıldız ver + yorum yaz" penceresini açar (iOS: SKStoreReviewController, Android: Play In-App Review).
// Pencereyi ne zaman göstereceğine son kararı Apple/Google verir (iOS'ta yılda en fazla 3 kez).
// Sadece Android/iOS uygulamasında çalışır; web sürümünde hiçbir şey yapmaz.
(function () {
  const Cap = window.Capacitor;
  const Review = Cap && Cap.isNativePlatform && Cap.isNativePlatform() && Cap.Plugins && Cap.Plugins.InAppReview;
  if (!Review) return;

  const KEY = 'wx_review';
  const MIN_OPENS = 3;               // en az 3 açılış
  const MIN_DAYS = 1;                // ilk açılıştan en az 1 gün sonra
  const AGAIN_DAYS = 60;             // tekrar sormadan önce beklenecek gün
  const DAY = 864e5;

  let s;
  try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { s = {}; }
  const now = Date.now();
  s.first = s.first || now;
  s.opens = (s.opens || 0) + 1;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* yok say */ } };
  save();

  const ready = s.opens >= MIN_OPENS && now - s.first >= MIN_DAYS * DAY && (!s.asked || now - s.asked >= AGAIN_DAYS * DAY);
  if (!ready) return;

  // haritayı ve tahmini gördükten sonra sor, açılışta hemen değil
  setTimeout(() => {
    if (document.hidden) return;
    s.asked = Date.now();
    save();
    Promise.resolve(Review.requestReview()).catch(() => {});
  }, 20000);
})();
