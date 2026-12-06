import SwiftUI

/// Dromos on iPad and iPhone. The practice app itself is the web app; this shell gives it
/// what a browser tab cannot: a screen that stays on, an audio session set up for playing
/// along with a microphone, a microphone permission asked once, and saved takes that go to
/// the share sheet.
@main
struct DromosApp: App {
    @StateObject private var shell = WebShell()

    var body: some Scene {
        WindowGroup {
            ZStack {
                Color("Ink").ignoresSafeArea()
                WebShellView(shell: shell).ignoresSafeArea()
                if shell.state == .offline {
                    OfflineView { shell.reload() }
                }
            }
            .preferredColorScheme(.dark)
            .statusBarHidden(false)
            .persistentSystemOverlays(.hidden)
        }
    }
}

/// Shown only when the first load fails and nothing is cached yet.
struct OfflineView: View {
    let retry: () -> Void

    var body: some View {
        VStack(spacing: 18) {
            Text("Δρόμος")
                .font(.custom("Didot", size: 54))
                .foregroundStyle(Color(red: 0.937, green: 0.902, blue: 0.824))
            Text("Dromos needs the network once, to fetch the app. After that it opens without it.")
                .font(.body)
                .multilineTextAlignment(.center)
                .foregroundStyle(Color(red: 0.937, green: 0.902, blue: 0.824).opacity(0.72))
                .frame(maxWidth: 420)
            Button("Try again", action: retry)
                .buttonStyle(.borderedProminent)
                .tint(Color("AccentColor"))
                .controlSize(.large)
        }
        .padding(32)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color("Ink").ignoresSafeArea())
    }
}
