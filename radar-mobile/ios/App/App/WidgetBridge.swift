import Capacitor
import WidgetKit

// Ana ekran widget'ı için köprü (Android'deki WidgetBridge ile aynı): uygulamanın kayıtlı konumu, yer adı,
// veri adresi ve telefonun dilindeki yazılar ortak alana (App Group) yazılır; widget buradan okur.
// Yalnız bu cihazda saklanır.
@objc(WidgetBridgePlugin)
public class WidgetBridgePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "WidgetBridgePlugin"
    public let jsName = "BoranWidget"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise)
    ]

    @objc func update(_ call: CAPPluginCall) {
        let cfg = call.getString("cfg") ?? ""
        UserDefaults(suiteName: "group.boran.hava.durumu")?.set(cfg, forKey: "cfg")
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }
}

public class BoranBridgeViewController: CAPBridgeViewController {
    public override func capacitorDidLoad() {
        bridge?.registerPluginInstance(WidgetBridgePlugin())
    }
}
