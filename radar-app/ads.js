// Reklam (AdMob banner) + gizlilik onayı (Google UMP — AB/İngiltere/İsviçre kullanıcılarına onay formu).
// Sadece Android/iOS uygulamasında çalışır; web sürümünde hiçbir şey yapmaz.
(function () {
  const Cap = window.Capacitor;
  const AdMob = Cap && Cap.isNativePlatform && Cap.isNativePlatform() && Cap.Plugins && Cap.Plugins.AdMob;
  const cfg = window.WX_ADMOB || {};
  const root = document.documentElement;
  window.WX_ADS = { native: !!AdMob, privacyRequired: false, showPrivacyOptions: null };
  if (!AdMob) return;

  const ios = Cap.getPlatform() === 'ios';
  const adId = ios ? cfg.iosBanner : cfg.androidBanner;
  const testIds = /3940256099942544/.test(adId || '');

  function setHeight(h) {
    root.style.setProperty('--ad-h', (h > 0 ? Math.ceil(h) : 0) + 'px');
    root.classList.toggle('has-ad', h > 0);
    window.dispatchEvent(new Event('resize'));          // harita boyutu / alt panel yeniden hesaplansın
  }

  async function start() {
    try {
      let info = await AdMob.requestConsentInfo();
      if (info.isConsentFormAvailable && info.status === 'REQUIRED') info = await AdMob.showConsentForm();
      window.WX_ADS.privacyRequired = info.privacyOptionsRequirementStatus === 'REQUIRED';
      window.WX_ADS.showPrivacyOptions = () => AdMob.showPrivacyOptionsForm().catch(() => {});
      document.dispatchEvent(new Event('wx-ads-consent'));
      if (!info.canRequestAds) return;                  // onay yoksa reklam isteği yapılmaz

      if (ios) { try { await AdMob.requestTrackingAuthorization(); } catch (e) { /* iOS 14 öncesi */ } }
      await AdMob.initialize({ maxAdContentRating: 'General' });

      AdMob.addListener('bannerAdSizeChanged', (s) => setHeight(s && s.height));
      AdMob.addListener('bannerAdFailedToLoad', () => setHeight(0));
      await AdMob.showBanner({ adId, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: 0, isTesting: testIds });
    } catch (e) {
      console.warn('Reklam başlatılamadı: ' + ((e && (e.message || e.code)) || JSON.stringify(e)));
      setHeight(0);
    }
  }

  // Harita ve arayüz önce açılsın, reklam sonra gelsin
  if (document.readyState === 'complete') setTimeout(start, 800);
  else window.addEventListener('load', () => setTimeout(start, 800));
})();
