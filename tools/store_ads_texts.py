"""Reklam tarzı mağaza görsellerinin yazıları (store_ads.py)."""
AD = {
"tr": dict(
 brand="BORAN HAVA DURUMU",
 fh="Yağmuru gelmeden gör", fs="Saat saat yağmur, kar ve rüzgar haritası", fw="Ücretsiz · 4 gün · Tüm dünya",
 slides=[
  dict(h="Yağmuru <em>gelmeden</em> gör", s="Yağmur, kar ve bulut saat saat haritada",
       chips=["⏱️ Saat saat", "📅 4 gün", "🆓 Ücretsiz"], card=("text", "☔ 15:00'te yağmur başlıyor")),
  dict(h="Daha <em>isabetli</em> tahmin", s="Avrupa ve ABD hava modelleri birlikte",
       chips=["🌡️ Sıcaklık", "💨 Rüzgar", "💧 Nem"], card=("text", "✅ 3 hava modeli tek ekranda")),
  dict(h="Her sabah <em>haber</em> verir", s="Yağmur ya da kar başlıyorsa bildirim gelir",
       chips=["🔔 07:30", "❄️ Kar", "☔ Yağmur"],
       card=("notif", "şimdi", "☔ Bugün 14:00'te yağmur başlıyor", "17:00'ye kadar sürecek · 6° / 12°")),
  dict(h="<em>Canlı</em> kameralar", s="Gökyüzü şu an nasıl, kendi gözünle gör",
       chips=["🌍 Dünya genelinde", "📷 2.300+ kamera"], card=("live", "CANLI")),
  dict(h="Sıcaklık ve <em>rüzgar</em>", s="Şehir şehir sıcaklık, rüzgarın yönü ve gücü",
       chips=["🏙️ Şehirler", "🌬️ Rüzgar akışı", "🌙 Gece modu"], card=("text", "🌬️ Rüzgar canlı akar")),
 ]),
}
