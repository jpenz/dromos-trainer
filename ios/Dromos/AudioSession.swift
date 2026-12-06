import AVFoundation

/// One place that decides how the app holds the device's audio.
///
/// Play-along (no microphone): `.playback`, so the click and the reference notes sound
/// even with the ring switch off.
/// Microphone on (scoring, tuner, take recorder): `.playAndRecord` in `.measurement` mode,
/// which turns off the system's voice processing (echo cancelling, automatic gain) so the
/// pitch detector and the recorder hear the instrument as it is, with the sound still on
/// the speaker or on Bluetooth headphones.
///
/// WebKit also manages the session while a page captures audio. Whether these settings
/// hold through a capture has to be checked on a real iPad; nothing here has been run.
enum AudioSession {
    static func playAlong() {
        apply(category: .playback, mode: .default, options: [])
    }

    static func withMicrophone() {
        apply(category: .playAndRecord, mode: .measurement,
              options: [.defaultToSpeaker, .allowBluetoothA2DP])
    }

    private static func apply(category: AVAudioSession.Category, mode: AVAudioSession.Mode,
                              options: AVAudioSession.CategoryOptions) {
        let session = AVAudioSession.sharedInstance()
        do {
            try session.setCategory(category, mode: mode, options: options)
            // A short buffer keeps the click tight against the player. The system may give more.
            try session.setPreferredIOBufferDuration(0.005)
            try session.setActive(true)
        } catch {
            // The web app still plays on WebKit's own session; nothing to recover here.
            print("AudioSession: \(error.localizedDescription)")
        }
    }
}
