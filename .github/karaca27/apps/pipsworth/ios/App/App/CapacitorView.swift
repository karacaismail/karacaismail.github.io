import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        // Capacitor'ın hazır denetleyicisi yerine yerel kabuk kullanılır.
        ZarUstasiDenetleyici()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
