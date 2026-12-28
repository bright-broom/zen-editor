import Capacitor
import UIKit

final class EditorViewController: CAPBridgeViewController {
    let documents = DocumentsPlugin()

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(documents)
        view.backgroundColor = .systemBackground
        webView?.isOpaque = false
        webView?.backgroundColor = .systemBackground
        webView?.scrollView.backgroundColor = .systemBackground
    }
}
