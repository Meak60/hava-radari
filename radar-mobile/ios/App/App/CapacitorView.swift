import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> BoranBridgeViewController {
        BoranBridgeViewController()
    }

    public func updateUIViewController(_ vc: BoranBridgeViewController, context: Context) {}
}
