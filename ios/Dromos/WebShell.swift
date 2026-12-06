import SwiftUI
import UIKit
import WebKit

/// Owns the web view that runs Dromos and everything the page asks the device for.
///
/// The page is the live web app (the same code as dromos-trainer.vercel.app). Its service
/// worker runs here because the host is an app-bound domain (see WKAppBoundDomains in the
/// Info.plist), so after one online launch the app opens with no network, and a new web
/// release reaches the iPad without an App Store update.
///
/// Page to shell: `window.webkit.messageHandlers.dromos.postMessage({ type, ... })`
///   keepAwake { on: Bool }   hold the screen on while a drill plays
@MainActor
final class WebShell: NSObject, ObservableObject {
    enum LoadState { case loading, ready, offline }

    static let home = URL(string: "https://dromos-trainer.vercel.app/")!
    private static let ink = UIColor(red: 0.086, green: 0.067, blue: 0.051, alpha: 1)

    @Published var state: LoadState = .loading
    let webView: WKWebView

    private var hasLoadedOnce = false
    private var downloads: [WKDownload: URL] = [:]

    override init() {
        let configuration = WKWebViewConfiguration()
        configuration.allowsInlineMediaPlayback = true
        configuration.mediaTypesRequiringUserActionForPlayback = []
        configuration.limitsNavigationsToAppBoundDomains = true
        configuration.applicationNameForUserAgent = "DromosApp/1.0"

        // No grey flash on tap and no long-press link menu: it is an instrument panel, not a page.
        let chrome = WKUserScript(
            source: """
            window.DromosNativeShell = { platform: "ios", version: "1.0" };
            const style = document.createElement("style");
            style.textContent = "html{-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}";
            document.documentElement.appendChild(style);
            """,
            injectionTime: .atDocumentStart,
            forMainFrameOnly: true
        )
        configuration.userContentController.addUserScript(chrome)

        webView = WKWebView(frame: .zero, configuration: configuration)
        super.init()

        configuration.userContentController.add(MessageRelay(self), name: "dromos")
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.isOpaque = false
        webView.backgroundColor = Self.ink
        webView.underPageBackgroundColor = Self.ink
        webView.scrollView.backgroundColor = Self.ink
        // The page lays itself out against the safe areas (viewport-fit=cover).
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.scrollView.alwaysBounceHorizontal = false
        webView.allowsBackForwardNavigationGestures = false
        webView.allowsLinkPreview = false
        #if DEBUG
        webView.isInspectable = true
        #endif

        AudioSession.playAlong()
        NotificationCenter.default.addObserver(
            self, selector: #selector(becameActive),
            name: UIApplication.didBecomeActiveNotification, object: nil
        )
        load()
    }

    func load() {
        state = hasLoadedOnce ? .ready : .loading
        webView.load(URLRequest(url: Self.home))
    }

    func reload() {
        load()
    }

    @objc private func becameActive() {
        // After a long time in the background iOS may have dropped the page.
        if webView.url == nil { load() }
    }

    fileprivate func handle(_ body: Any) {
        guard let message = body as? [String: Any], let type = message["type"] as? String else { return }
        switch type {
        case "keepAwake":
            UIApplication.shared.isIdleTimerDisabled = (message["on"] as? Bool) ?? false
        default:
            break
        }
    }

    private func isHome(_ url: URL) -> Bool {
        url.host == Self.home.host
    }

    private func topViewController() -> UIViewController? {
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        let window = scenes.flatMap { $0.windows }.first { $0.isKeyWindow }
        var top = window?.rootViewController
        while let presented = top?.presentedViewController { top = presented }
        return top
    }

    /// A saved take goes to the share sheet: Files, AirDrop, Voice Memos, a message.
    private func share(_ file: URL) {
        guard let presenter = topViewController() else { return }
        let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        if let popover = sheet.popoverPresentationController {
            popover.sourceView = presenter.view
            popover.sourceRect = CGRect(x: presenter.view.bounds.midX, y: presenter.view.bounds.midY, width: 1, height: 1)
            popover.permittedArrowDirections = []
        }
        presenter.present(sheet, animated: true)
    }
}

/// The content controller keeps its handler alive, so it gets this relay and not the shell.
private final class MessageRelay: NSObject, WKScriptMessageHandler {
    private weak var shell: WebShell?

    init(_ shell: WebShell) {
        self.shell = shell
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        let body = message.body
        Task { @MainActor in self.shell?.handle(body) }
    }
}

// MARK: - Navigation

extension WebShell: WKNavigationDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if navigationAction.shouldPerformDownload {
            decisionHandler(.download)
            return
        }
        guard let url = navigationAction.request.url else {
            decisionHandler(.cancel)
            return
        }
        let inPage = ["about", "blob", "data"].contains(url.scheme ?? "")
        let isMainFrame = navigationAction.targetFrame?.isMainFrame ?? true
        if inPage || isHome(url) || !isMainFrame {
            decisionHandler(.allow)
            return
        }
        // Anything else (a source link, a video) opens in Safari or its own app.
        UIApplication.shared.open(url)
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse,
                 decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        decisionHandler(navigationResponse.canShowMIMEType ? .allow : .download)
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        download.delegate = self
    }

    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) {
        download.delegate = self
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        hasLoadedOnce = true
        state = .ready
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code == NSURLErrorCancelled { return }
        if !hasLoadedOnce { state = .offline }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        load()
    }
}

// MARK: - Saved takes

extension WebShell: WKDownloadDelegate {
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse,
                  suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent("takes", isDirectory: true)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let name = suggestedFilename.isEmpty ? "dromos-take" : suggestedFilename
        let file = folder.appendingPathComponent(name)
        try? FileManager.default.removeItem(at: file)
        downloads[download] = file
        completionHandler(file)
    }

    func downloadDidFinish(_ download: WKDownload) {
        if let file = downloads.removeValue(forKey: download) { share(file) }
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        downloads.removeValue(forKey: download)
    }
}

// MARK: - What the page asks the device for

extension WebShell: WKUIDelegate {
    /// The system asks for the microphone once. After that the page is not asked again.
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin,
                 initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType,
                 decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        guard origin.host == Self.home.host, type == .microphone else {
            decisionHandler(.deny)
            return
        }
        AudioSession.withMicrophone()
        decisionHandler(.grant)
    }

    /// A link that asks for a new window opens outside the app.
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url, !isHome(url) { UIApplication.shared.open(url) }
        return nil
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        guard let presenter = topViewController() else { completionHandler(); return }
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        presenter.present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        guard let presenter = topViewController() else { completionHandler(false); return }
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        presenter.present(alert, animated: true)
    }
}

// MARK: - SwiftUI

struct WebShellView: UIViewRepresentable {
    @ObservedObject var shell: WebShell

    func makeUIView(context: Context) -> WKWebView {
        shell.webView
    }

    func updateUIView(_ webView: WKWebView, context: Context) {}
}
