import Capacitor
import UIKit
import UniformTypeIdentifiers
import WebKit

@objc(DocumentsPlugin)
final class DocumentsPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "DocumentsPlugin"
    let jsName = "Documents"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "open", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "create", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "read", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "write", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "share", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "print", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "leave", returnType: CAPPluginReturnPromise)
    ]

    private static let maxFileSize = 10 * 1024 * 1024
    private let fileQueue = DispatchQueue(label: "dev.brightbroom.zeneditor.files", qos: .userInitiated)
    private var pickerCall: CAPPluginCall?
    private var printJob: PrintJob?

    func openFiles(_ urls: [URL]) {
        let files = urls.filter(\.isFileURL).map { (try? describe($0)) ?? unreadable($0) }
        guard !files.isEmpty else { return }
        notifyListeners("filesOpened", data: ["files": files], retainUntilConsumed: true)
    }

    @objc func open(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let picker = UIDocumentPickerViewController(forOpeningContentTypes: [.data], asCopy: false)
            picker.allowsMultipleSelection = UIDevice.current.userInterfaceIdiom == .pad
            self.present(picker, for: call)
        }
    }

    @objc func create(_ call: CAPPluginCall) {
        let name = call.getString("name") ?? "untitled.txt"
        DispatchQueue.main.async {
            do {
                let url = try self.makeTemporaryFile(name: name, data: Data())
                self.present(UIDocumentPickerViewController(forExporting: [url], asCopy: true), for: call)
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }

    @objc func read(_ call: CAPPluginCall) {
        fileQueue.async {
            self.access(call, write: false) { url in
                let values = try url.resourceValues(forKeys: [.fileSizeKey, .contentModificationDateKey])
                guard values.fileSize ?? 0 <= Self.maxFileSize else {
                    call.reject("The file is too large", "TOO_LARGE")
                    return
                }
                let data = try Data(contentsOf: url)
                let modified = values.contentModificationDate?.timeIntervalSince1970 ?? 0
                call.resolve([
                    "data": data.base64EncodedString(),
                    "modified": (modified * 1000).rounded()
                ])
            }
        }
    }

    @objc func write(_ call: CAPPluginCall) {
        guard let data = decodeContent(call) else { return }
        fileQueue.async {
            self.access(call, write: true) { url in
                try data.write(to: url)
                call.resolve()
            }
        }
    }

    @objc func share(_ call: CAPPluginCall) {
        guard let data = decodeContent(call) else { return }
        let name = call.getString("name") ?? "untitled.txt"
        DispatchQueue.main.async {
            guard let controller = self.bridge?.viewController else { return call.reject("No view") }
            do {
                let url = try self.makeTemporaryFile(name: name, data: data)
                let sheet = UIActivityViewController(activityItems: [url], applicationActivities: nil)
                sheet.popoverPresentationController?.sourceView = controller.view
                sheet.popoverPresentationController?.sourceRect = self.sheetAnchor(in: controller.view)
                sheet.popoverPresentationController?.permittedArrowDirections = []
                sheet.completionWithItemsHandler = { _, _, _, _ in
                    try? FileManager.default.removeItem(at: url.deletingLastPathComponent())
                    call.resolve()
                }
                controller.present(sheet, animated: true)
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }

    @objc func print(_ call: CAPPluginCall) {
        let name = call.getString("name") ?? ""
        let html = call.getString("html") ?? ""
        DispatchQueue.main.async {
            guard let view = self.bridge?.viewController?.view else { return call.reject("No view") }
            let job = PrintJob(name: name, anchor: self.sheetAnchor(in: view), view: view) { [weak self] in
                self?.printJob = nil
                call.resolve()
            }
            self.printJob = job
            job.start(html: html)
        }
    }

    @objc func leave(_ call: CAPPluginCall) {
        call.resolve()
    }

    private func present(_ picker: UIDocumentPickerViewController, for call: CAPPluginCall) {
        guard let controller = bridge?.viewController else { return call.reject("No view") }
        finishPicking([])
        pickerCall = call
        picker.delegate = self
        controller.present(picker, animated: true)
    }

    private func finishPicking(_ urls: [URL]) {
        guard let call = pickerCall else { return }
        pickerCall = nil
        do {
            call.resolve(["files": try urls.map(describe)])
        } catch {
            call.reject(error.localizedDescription)
        }
    }

    private func describe(_ url: URL) throws -> JSObject {
        let hasScope = url.startAccessingSecurityScopedResource()
        defer { if hasScope { url.stopAccessingSecurityScopedResource() } }
        let bookmark = try url.bookmarkData()
        return [
            "token": bookmark.base64EncodedString(),
            "key": url.standardizedFileURL.path,
            "name": url.lastPathComponent.precomposedStringWithCanonicalMapping
        ]
    }

    private func unreadable(_ url: URL) -> JSObject {
        ["token": "", "key": url.path, "name": url.lastPathComponent]
    }

    private func access(_ call: CAPPluginCall, write: Bool, _ body: (URL) throws -> Void) {
        var isStale = false
        guard let token = call.getString("token"),
              let bookmark = Data(base64Encoded: token),
              let url = try? URL(resolvingBookmarkData: bookmark, bookmarkDataIsStale: &isStale) else {
            call.reject("The file is missing", "NOT_FOUND")
            return
        }
        let hasScope = url.startAccessingSecurityScopedResource()
        defer { if hasScope { url.stopAccessingSecurityScopedResource() } }

        guard !write || FileManager.default.fileExists(atPath: url.path) else {
            call.reject("The file is missing", "NOT_FOUND")
            return
        }

        var coordinationError: NSError?
        let run: (URL) -> Void = { coordinatedURL in
            do {
                try body(coordinatedURL)
            } catch {
                self.reject(call, error)
            }
        }
        let coordinator = NSFileCoordinator()
        if write {
            coordinator.coordinate(writingItemAt: url, options: [], error: &coordinationError, byAccessor: run)
        } else {
            coordinator.coordinate(readingItemAt: url, options: [], error: &coordinationError, byAccessor: run)
        }
        if let coordinationError { reject(call, coordinationError) }
    }

    private func reject(_ call: CAPPluginCall, _ error: Error) {
        let code = (error as? CocoaError)?.code
        let isMissing = code == .fileNoSuchFile || code == .fileReadNoSuchFile
        call.reject(error.localizedDescription, isMissing ? "NOT_FOUND" : nil, error)
    }

    private func decodeContent(_ call: CAPPluginCall) -> Data? {
        guard let content = call.getString("data"), let data = Data(base64Encoded: content) else {
            call.reject("Invalid content")
            return nil
        }
        return data
    }

    private func makeTemporaryFile(name: String, data: Data) throws -> URL {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let url = folder.appendingPathComponent(name.replacingOccurrences(of: "/", with: "_"))
        try data.write(to: url)
        return url
    }

    private func sheetAnchor(in view: UIView) -> CGRect {
        CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
    }
}

extension DocumentsPlugin: UIDocumentPickerDelegate {
    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        finishPicking(urls)
    }

    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        finishPicking([])
    }
}

private final class PrintJob: NSObject, WKNavigationDelegate {
    private let name: String
    private let anchor: CGRect
    private weak var view: UIView?
    private let onFinish: () -> Void
    private let page: WKWebView

    init(name: String, anchor: CGRect, view: UIView, onFinish: @escaping () -> Void) {
        self.name = name
        self.anchor = anchor
        self.view = view
        self.onFinish = onFinish
        let configuration = WKWebViewConfiguration()
        configuration.defaultWebpagePreferences.allowsContentJavaScript = false
        page = WKWebView(frame: CGRect(x: 0, y: 0, width: 595, height: 842), configuration: configuration)
        super.init()
        page.navigationDelegate = self
    }

    func start(html: String) {
        page.loadHTMLString(html, baseURL: nil)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard let view else { return onFinish() }
        let info = UIPrintInfo(dictionary: nil)
        info.jobName = name
        info.outputType = .general
        let formatter = webView.viewPrintFormatter()
        formatter.perPageContentInsets = UIEdgeInsets(top: 42, left: 42, bottom: 42, right: 42)
        let controller = UIPrintInteractionController()
        controller.printInfo = info
        controller.printFormatter = formatter
        controller.present(from: anchor, in: view, animated: true) { [onFinish] _, _, _ in onFinish() }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        onFinish()
    }
}
