// Ana ekran widget'ı (iOS): konumdaki anlık sıcaklık, hava simgesi, durum, hissedilen ve rüzgar hamlesi.
// Veriyi uygulamanın kullandığı aynı NOAA GFS dosyasından kendisi indirir (yaklaşık 30 dakikada bir).
// Konum telefonda kalır; yalnız tahmin dosyası indirilir. Çözümleme app.js (sampleAt / wxCode) ile aynıdır.
import WidgetKit
import SwiftUI
import CoreLocation
import UIKit

private let DATA_URL = "https://meak60.github.io/hava-radari/gfs/"
private let GW = 720, GA = 361, GC = 361 + 181

// MARK: - Dil
private struct Txt {
    let feels: String, kmh: String, needLoc: String, noData: String
    let w: [Int: String]
}
private let TXT: [String: Txt] = [
    "tr": Txt(feels: "Hissedilen", kmh: "km/sa", needLoc: "Konum için uygulamayı aç", noData: "Veri alınamadı",
              w: [0: "Açık", 1: "Az bulutlu", 2: "Parçalı bulutlu", 3: "Kapalı", 45: "Sis", 61: "Hafif yağmur", 63: "Yağmur", 65: "Şiddetli yağmur",
                  71: "Hafif kar", 73: "Kar", 75: "Yoğun kar", 95: "Fırtına", 96: "Dolu"]),
    "en": Txt(feels: "Feels", kmh: "km/h", needLoc: "Open the app for location", noData: "No data",
              w: [0: "Clear", 1: "Mostly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Fog", 61: "Light rain", 63: "Rain", 65: "Heavy rain",
                  71: "Light snow", 73: "Snow", 75: "Heavy snow", 95: "Thunderstorm", 96: "Hail"]),
    "zh": Txt(feels: "体感", kmh: "公里/时", needLoc: "打开应用以获取位置", noData: "无数据",
              w: [0: "晴", 1: "晴间多云", 2: "多云", 3: "阴", 45: "雾", 61: "小雨", 63: "雨", 65: "大雨", 71: "小雪", 73: "雪", 75: "大雪", 95: "雷暴", 96: "冰雹"]),
    "hi": Txt(feels: "महसूस", kmh: "किमी/घं", needLoc: "स्थान के लिए ऐप खोलें", noData: "डेटा नहीं",
              w: [0: "साफ़", 1: "ज़्यादातर साफ़", 2: "आंशिक बादल", 3: "बादल छाए", 45: "कोहरा", 61: "हल्की बारिश", 63: "बारिश", 65: "भारी बारिश",
                  71: "हल्की बर्फ़", 73: "बर्फ़", 75: "भारी बर्फ़", 95: "तूफ़ान", 96: "ओले"]),
    "es": Txt(feels: "Sensación", kmh: "km/h", needLoc: "Abre la app para la ubicación", noData: "Sin datos",
              w: [0: "Despejado", 1: "Poco nuboso", 2: "Parcialmente nublado", 3: "Cubierto", 45: "Niebla", 61: "Lluvia ligera", 63: "Lluvia", 65: "Lluvia fuerte",
                  71: "Nieve ligera", 73: "Nieve", 75: "Nevada fuerte", 95: "Tormenta", 96: "Granizo"]),
    "ar": Txt(feels: "المحسوسة", kmh: "كم/س", needLoc: "افتح التطبيق لتحديد الموقع", noData: "لا توجد بيانات",
              w: [0: "صافٍ", 1: "صافٍ غالبًا", 2: "غائم جزئيًا", 3: "غائم", 45: "ضباب", 61: "مطر خفيف", 63: "مطر", 65: "مطر غزير",
                  71: "ثلج خفيف", 73: "ثلج", 75: "ثلج كثيف", 95: "عاصفة رعدية", 96: "بَرَد"]),
    "fr": Txt(feels: "Ressenti", kmh: "km/h", needLoc: "Ouvrez l'app pour la position", noData: "Pas de données",
              w: [0: "Dégagé", 1: "Peu nuageux", 2: "Partiellement nuageux", 3: "Couvert", 45: "Brouillard", 61: "Pluie faible", 63: "Pluie", 65: "Forte pluie",
                  71: "Neige faible", 73: "Neige", 75: "Forte neige", 95: "Orage", 96: "Grêle"]),
    "bn": Txt(feels: "অনুভূত", kmh: "কিমি/ঘ", needLoc: "অবস্থানের জন্য অ্যাপ খুলুন", noData: "তথ্য নেই",
              w: [0: "পরিষ্কার", 1: "প্রায় পরিষ্কার", 2: "আংশিক মেঘলা", 3: "মেঘাচ্ছন্ন", 45: "কুয়াশা", 61: "হালকা বৃষ্টি", 63: "বৃষ্টি", 65: "ভারী বৃষ্টি",
                  71: "হালকা তুষার", 73: "তুষার", 75: "ভারী তুষার", 95: "বজ্রঝড়", 96: "শিলাবৃষ্টি"]),
    "pt": Txt(feels: "Sensação", kmh: "km/h", needLoc: "Abra o app para a localização", noData: "Sem dados",
              w: [0: "Céu limpo", 1: "Poucas nuvens", 2: "Parcialmente nublado", 3: "Encoberto", 45: "Neblina", 61: "Chuva fraca", 63: "Chuva", 65: "Chuva forte",
                  71: "Neve fraca", 73: "Neve", 75: "Neve forte", 95: "Tempestade", 96: "Granizo"]),
    "ru": Txt(feels: "Ощущается", kmh: "км/ч", needLoc: "Откройте приложение для геопозиции", noData: "Нет данных",
              w: [0: "Ясно", 1: "Малооблачно", 2: "Переменная облачность", 3: "Пасмурно", 45: "Туман", 61: "Небольшой дождь", 63: "Дождь", 65: "Сильный дождь",
                  71: "Небольшой снег", 73: "Снег", 75: "Сильный снег", 95: "Гроза", 96: "Град"]),
]
private var T: Txt {
    for l in Locale.preferredLanguages {
        let b = String(l.prefix(2)).lowercased()
        if let t = TXT[b] { return t }
    }
    return TXT["en"]!
}

// MARK: - Veri
struct WxNow: Codable {
    var at: Date
    var temp: Double
    var feels: Double?
    var gust: Double?
    var code: Int
    var day: Bool
    var place: String
}

private func smooth(_ a: Double, _ b: Double, _ x: Double) -> Double {
    let t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)
}

/// app.js sampleAt ile aynı (çift doğrusal). px: RGBA bayt dizisi, w×h.
private func sample(_ px: [UInt8], _ h: Int, _ latIn: Double, _ lonIn: Double) -> [Double] {
    let lon = (lonIn.truncatingRemainder(dividingBy: 360) + 360).truncatingRemainder(dividingBy: 360)
    let lat = max(-90, min(90, latIn))
    let ext = h >= GC + 181
    var out = [Double](repeating: 0, count: ext ? 12 : 6)
    func p(_ x: Int, _ y: Int, _ c: Int) -> Double { Double(px[(y * GW + x) * 4 + c]) }
    var y = (90 - lat) * 2, x = lon * 2
    var i = min(GA - 2, Int(floor(y))), j = Int(floor(x)) % GW, j1 = (j + 1) % GW
    var ty = y - Double(i), tx = x - floor(x)
    var w = [(1 - tx) * (1 - ty), tx * (1 - ty), (1 - tx) * ty, tx * ty]
    var q = [(j, i), (j1, i), (j, i + 1), (j1, i + 1)]
    for k in 0..<4 {
        let (cx, cy) = q[k]
        let g = p(cx, cy, 1) / 50
        out[0] += g * g * w[k]
        out[1] += p(cx, cy, 2) / 255 * w[k]
        out[2] += p(cx, cy, 0) / 255 * w[k]
    }
    y = 90 - lat; x = lon
    i = min(179, Int(floor(y))); j = Int(floor(x)) % 360; j1 = (j + 1) % 360
    ty = y - Double(i); tx = x - floor(x)
    w = [(1 - tx) * (1 - ty), tx * (1 - ty), (1 - tx) * ty, tx * ty]
    q = [(j, i), (j1, i), (j, i + 1), (j1, i + 1)]
    for k in 0..<4 {
        let (cx, cy) = q[k]
        out[3] += (p(cx, GA + cy, 0) - 128) / 2 * 3.6 * w[k]
        out[4] += (p(cx, GA + cy, 1) - 128) / 2 * 3.6 * w[k]
        out[5] += (p(cx, GA + cy, 2) / 2 - 60) * w[k]
        if ext {
            out[6] += p(cx + 360, GA + cy, 0) / 4 * 3.6 * w[k]
            out[7] += (p(cx + 360, GA + cy, 1) / 2 - 60) * w[k]
            out[8] += p(cx + 360, GA + cy, 2) / 2.55 * w[k]
            out[9] += p(cx, GC + cy, 0) * 100 * w[k]
            let sn = p(cx, GC + cy, 1) / 16, ce = p(cx, GC + cy, 2) / 4
            out[10] += sn * sn * w[k]
            out[11] += ce * ce * w[k]
        }
    }
    return out
}

private func wxCode(_ v: [Double]) -> Int {
    let P = v[0], SF = v[1], C = v[2]
    if v.count > 11 {
        let k = smooth(150, 1200, v[11]) * smooth(0.15, 1.2, P)
        let st = k >= 0.55 ? 2 : k >= 0.2 ? 1 : 0
        if st > 0 && SF <= 0.5 { return st == 2 ? 96 : 95 }
        if P < 0.1 && v[9] < 1000 { return 45 }
    }
    if P >= 0.1 {
        if SF > 0.5 { return P < 0.5 ? 71 : P < 2 ? 73 : 75 }
        return P < 0.5 ? 61 : P < 3 ? 63 : 65
    }
    return C < 0.15 ? 0 : C < 0.45 ? 1 : C < 0.8 ? 2 : 3
}

private func sunElev(_ lat: Double, _ lon: Double, _ date: Date) -> Double {
    let rad = Double.pi / 180, n = date.timeIntervalSince1970 * 1000 / 864e5 - 10957.5
    let g = (357.529 + 0.98560028 * n) * rad, q = 280.459 + 0.98564736 * n
    let Lm = (q + 1.915 * sin(g) + 0.02 * sin(2 * g)) * rad, e = (23.439 - 4e-7 * n) * rad
    let dec = asin(sin(e) * sin(Lm)), ra = atan2(cos(e) * sin(Lm), cos(Lm))
    let ha = (280.46061837 + 360.98564736629 * n + lon) * rad - ra
    return asin(sin(lat * rad) * sin(dec) + cos(lat * rad) * cos(dec) * cos(ha)) / rad
}

private func icon(_ c: Int, _ day: Bool) -> String {
    if !day && (c == 0 || c == 1) { return "🌙" }
    if !day && c == 2 { return "☁️" }
    switch c {
    case 0: return "☀️"; case 1: return "🌤️"; case 2: return "⛅"; case 3: return "☁️"
    case 45: return "🌫️"; case 61, 63, 65: return "🌧️"; case 71, 73: return "🌨️"; case 75: return "❄️"
    case 95, 96: return "⛈️"
    default: return "🌡️"
    }
}

private func pixels(_ data: Data) -> (bytes: [UInt8], h: Int)? {
    guard let img = UIImage(data: data)?.cgImage, img.width == GW, img.height >= GA + 181 else { return nil }
    let h = img.height
    var buf = [UInt8](repeating: 0, count: GW * h * 4)
    let ok: Bool = buf.withUnsafeMutableBytes { raw in
        guard let ctx = CGContext(data: raw.baseAddress, width: GW, height: h, bitsPerComponent: 8, bytesPerRow: GW * 4,
                                  space: CGColorSpace(name: CGColorSpace.sRGB)!,
                                  bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else { return false }
        ctx.interpolationQuality = .none
        ctx.draw(img, in: CGRect(x: 0, y: 0, width: GW, height: h))
        return true
    }
    return ok ? (buf, h) : nil
}

private func fetchNow(_ loc: CLLocation, base: String, knownName: String?) async throws -> WxNow {
    let cfg = URLSessionConfiguration.ephemeral
    cfg.timeoutIntervalForRequest = 12
    let s = URLSession(configuration: cfg)
    let (md, _) = try await s.data(from: URL(string: base + "latest.json")!)
    guard let meta = try JSONSerialization.jsonObject(with: md) as? [String: Any],
          let start = meta["start"] as? String, let path = meta["path"] as? String, let hours = meta["hours"] as? Int,
          let t0 = ISO8601DateFormatter().date(from: start) else { throw URLError(.cannotParseResponse) }
    let now = Date()
    let hIdx = max(0, min(hours - 1, Int((now.timeIntervalSince(t0) / 3600).rounded())))
    let (img, _) = try await s.data(from: URL(string: base + path + String(format: "h%03d.webp", hIdx))!)
    guard let px = pixels(img) else { throw URLError(.cannotDecodeContentData) }
    let la = loc.coordinate.latitude, lo = loc.coordinate.longitude
    let v = sample(px.bytes, px.h, la, lo)
    var place = knownName ?? ""
    if knownName == nil, let pm = try? await CLGeocoder().reverseGeocodeLocation(loc).first {
        place = pm.locality ?? pm.subAdministrativeArea ?? pm.administrativeArea ?? ""
    }
    return WxNow(at: now, temp: v[5], feels: v.count > 11 ? v[7] : nil, gust: v.count > 11 ? v[6] : nil,
                 code: wxCode(v), day: sunElev(la, lo, now) > -0.833, place: place)
}

// MARK: - Konum
// Önce telefonun konumu denenir (izin bilgisi gelene kadar beklenir); alınamazsa uygulamanın paylaştığı konum kullanılır.
@MainActor
private final class Locator: NSObject, CLLocationManagerDelegate {
    private let m = CLLocationManager()
    private var authCont: CheckedContinuation<Void, Never>?
    private var cont: CheckedContinuation<CLLocation?, Never>?
    func get() async -> CLLocation? {
        m.delegate = self
        m.desiredAccuracy = kCLLocationAccuracyKilometer
        await withCheckedContinuation { (c: CheckedContinuation<Void, Never>) in
            authCont = c
            DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak self] in self?.authDone() }
        }
        let st = m.authorizationStatus
        guard st == .authorizedWhenInUse || st == .authorizedAlways else { return nil }
        if let l = m.location, Date().timeIntervalSince(l.timestamp) < 1800 { return l }
        return await withCheckedContinuation { c in
            cont = c
            m.requestLocation()
            DispatchQueue.main.asyncAfter(deadline: .now() + 8) { [weak self] in self?.finish(self?.m.location) }
        }
    }
    private func authDone() { if let c = authCont { authCont = nil; c.resume() } }
    private func finish(_ l: CLLocation?) { if let c = cont { cont = nil; c.resume(returning: l) } }
    nonisolated func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        Task { @MainActor in self.authDone() }
    }
    nonisolated func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        let l = locations.last
        Task { @MainActor in self.finish(l) }
    }
    nonisolated func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        let l = manager.location
        Task { @MainActor in self.finish(l) }
    }
}

/// Uygulamanın paylaştığı ayarlar (widget.js → WidgetBridge): lat, lon, name, url, lang
private struct Shared {
    var lat: Double?, lon: Double?, name: String = "", url: String = DATA_URL
    var feels: String?, kmh: String?, hint: String?, w: [Int: String] = [:]
    static func load() -> Shared {
        var r = Shared()
        guard let s = UserDefaults(suiteName: "group.boran.hava.durumu")?.string(forKey: "cfg"),
              let o = (try? JSONSerialization.jsonObject(with: Data(s.utf8))) as? [String: Any] else { return r }
        r.lat = (o["lat"] as? NSNumber)?.doubleValue
        r.lon = (o["lon"] as? NSNumber)?.doubleValue
        r.name = o["name"] as? String ?? ""
        if let u = o["url"] as? String, u.hasPrefix("https://") { r.url = u.hasSuffix("/") ? u : u + "/" }
        r.hint = o["hint"] as? String
        if let l = o["lang"] as? [String: Any] {
            r.feels = l["feels"] as? String
            r.kmh = l["kmh"] as? String
            if let w = l["w"] as? [String: Any] {
                for (k, v) in w { if let i = Int(k), let t = v as? String, !t.isEmpty { r.w[i] = t } }
            }
        }
        return r
    }
}

// MARK: - Zaman çizelgesi
struct Entry: TimelineEntry {
    let date: Date
    let now: WxNow?
    let note: String?
}

struct Provider: TimelineProvider {
    private let key = "boran_last"
    func placeholder(in context: Context) -> Entry {
        Entry(date: Date(), now: WxNow(at: Date(), temp: 18, feels: 17, gust: 20, code: 1, day: true, place: "Boran"), note: nil)
    }
    func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) {
        if context.isPreview { completion(placeholder(in: context)); return }
        Task { completion(await load()) }
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
        Task {
            let e = await load()
            completion(Timeline(entries: [e], policy: .after(Date().addingTimeInterval(30 * 60))))
        }
    }
    private func cached() -> WxNow? {
        guard let d = UserDefaults.standard.data(forKey: key), let w = try? JSONDecoder().decode(WxNow.self, from: d) else { return nil }
        return Date().timeIntervalSince(w.at) < 3 * 3600 ? w : nil
    }
    private func load() async -> Entry {
        let sh = Shared.load()
        let shared = (sh.lat != nil && sh.lon != nil) ? CLLocation(latitude: sh.lat!, longitude: sh.lon!) : nil
        let dev = await Locator().get()
        guard let loc = dev ?? shared else { return Entry(date: Date(), now: cached(), note: sh.hint ?? T.needLoc) }
        // Telefonun konumu uygulamadaki konuma yakınsa (10 km) uygulamanın bulduğu yer adı kullanılır
        var name: String? = nil
        if let s = shared, !sh.name.isEmpty, dev == nil || dev!.distance(from: s) < 10_000 { name = sh.name }
        do {
            let w = try await fetchNow(loc, base: sh.url, knownName: name)
            if let d = try? JSONEncoder().encode(w) { UserDefaults.standard.set(d, forKey: key) }
            return Entry(date: Date(), now: w, note: nil)
        } catch {
            return Entry(date: Date(), now: cached(), note: T.noData)
        }
    }
}

// MARK: - Görünüm
struct BoranWidgetView: View {
    let entry: Entry
    var body: some View {
        let t = T
        let sh = Shared.load()
        VStack(alignment: .leading, spacing: 2) {
            Text(entry.now?.place.isEmpty == false ? entry.now!.place : "Boran")
                .font(.system(size: 12, weight: .bold)).foregroundColor(Color(red: 0.65, green: 0.76, blue: 0.85)).lineLimit(1)
            if let n = entry.now {
                HStack(spacing: 6) {
                    Text(icon(n.code, n.day)).font(.system(size: 28))
                    Text("\(Int(n.temp.rounded()))°").font(.system(size: 34, weight: .bold)).foregroundColor(.white)
                }
                Text(sh.w[n.code] ?? t.w[n.code] ?? "").font(.system(size: 13)).foregroundColor(.white).lineLimit(2)
                if let f = n.feels, let g = n.gust {
                    Text("\(sh.feels ?? t.feels) \(Int(f.rounded()))° · 💨 \(Int(g.rounded())) \(sh.kmh ?? t.kmh)")
                        .font(.system(size: 11)).foregroundColor(Color(red: 0.65, green: 0.76, blue: 0.85)).lineLimit(1).minimumScaleFactor(0.7)
                }
            } else {
                Text("🌤️").font(.system(size: 28))
                Text(entry.note ?? "").font(.system(size: 12)).foregroundColor(.white).lineLimit(3)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .widgetBackground()
    }
}

private let BG = LinearGradient(colors: [Color(red: 0.043, green: 0.227, blue: 0.357), Color(red: 0.031, green: 0.173, blue: 0.271)],
                                startPoint: .top, endPoint: .bottom)
private extension View {
    @ViewBuilder func widgetBackground() -> some View {
        if #available(iOSApplicationExtension 17.0, *) {
            self.containerBackground(for: .widget) { BG }
        } else {
            self.padding(14).background(BG)
        }
    }
}

@main
struct BoranWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "BoranWidget", provider: Provider()) { e in BoranWidgetView(entry: e) }
            .configurationDisplayName(Text("Boran Hava Durumu"))
            .description(Text(T.w[0] == "Açık" ? "Konumundaki anlık hava" : "Current weather at your location"))
            .supportedFamilies([.systemSmall])
    }
}
