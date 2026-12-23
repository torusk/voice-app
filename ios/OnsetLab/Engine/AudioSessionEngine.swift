import AVFAudio
import AVFoundation
import Accelerate
import Foundation

enum CaptureOutcome {
    case captured(samples: [Float], sampleRate: Double)
    case timeout
    case aborted
}

enum AudioEngineError: Error {
    case micDenied
    case failedToStart
}

/// Persistent hands-free audio capture & playback engine using AVAudioEngine.
/// Uses AVAudioSession mode `.measurement` to avoid AGC/noise-suppression flattening onsets.
final class AudioSessionEngine {
    private let audioQueue = DispatchQueue(label: "com.torusk.onsetlab.audio")
    private var engine: AVAudioEngine?
    private var playerNode: AVAudioPlayerNode?
    private var timePitchNode: AVAudioUnitTimePitch?
    private var isSessionOpen = false
    private var currentSampleRate: Double = 44100

    // Internal VAD state (guarded by audioQueue)
    private enum CaptureState {
        case standby
        case listening
        case speaking
    }

    private var captureState: CaptureState = .standby
    private var preRollChunks: [[Float]] = []
    private var preRollSampleCount = 0
    private var activeChunks: [[Float]] = []
    private var ambientSamples: [Float] = []
    private var ambientRms: Float = 0.005
    private var peakRms: Float = 0
    private var speechMs: Double = 0
    private var silenceMs: Double = 0
    private var listenElapsedMs: Double = 0
    private var utteranceElapsedMs: Double = 0

    private var levelHandler: ((Float) -> Void)?
    private var stateHandler: ((MicState) -> Void)?
    private var utteranceContinuation: CheckedContinuation<CaptureOutcome, Never>?

    private let preRollMs: Double = 180
    private let ambientWarmupMs: Double = 140
    private let minSpeechStartThresh: Float = 0.012
    private let minSpeechMs: Double = 50
    private let trailingSilenceMs: Double = 420
    private let maxUtteranceMs: Double = 2800
    private let listenTimeoutMs: Double = 8000

    func requestPermission() async -> Bool {
        await withCheckedContinuation { continuation in
            AVAudioApplication.requestRecordPermission { granted in
                continuation.resume(returning: granted)
            }
        }
    }

    func openSession() async throws {
        if isSessionOpen { return }

        let granted = await requestPermission()
        guard granted else {
            throw AudioEngineError.micDenied
        }

        let session = AVAudioSession.sharedInstance()
        do {
            try session.setCategory(
                .playAndRecord,
                mode: .measurement,
                options: [.defaultToSpeaker, .allowBluetoothHFP]
            )
            try session.setActive(true)
        } catch {
            throw AudioEngineError.failedToStart
        }

        let eng = AVAudioEngine()
        let inputNode = eng.inputNode
        let format = inputNode.outputFormat(forBus: 0)
        guard format.sampleRate > 0 else {
            throw AudioEngineError.failedToStart
        }

        currentSampleRate = format.sampleRate
        inputNode.removeTap(onBus: 0)
        inputNode.installTap(onBus: 0, bufferSize: 1024, format: format) { [weak self] buffer, _ in
            guard let self, let channelData = buffer.floatChannelData?[0] else { return }
            let count = Int(buffer.frameLength)
            guard count > 0 else { return }
            let chunk = Array(UnsafeBufferPointer(start: channelData, count: count))
            let sr = buffer.format.sampleRate
            self.audioQueue.async {
                self.handleIncomingChunk(chunk, sampleRate: sr)
            }
        }

        do {
            eng.prepare()
            try eng.start()
        } catch {
            inputNode.removeTap(onBus: 0)
            throw AudioEngineError.failedToStart
        }

        engine = eng
        isSessionOpen = true
    }

    func captureUtterance(
        onLevel: @escaping (Float) -> Void,
        onStateChange: @escaping (MicState) -> Void
    ) async -> CaptureOutcome {
        guard isSessionOpen else { return .aborted }

        return await withCheckedContinuation { continuation in
            audioQueue.async {
                if let existing = self.utteranceContinuation {
                    self.utteranceContinuation = nil
                    existing.resume(returning: .aborted)
                }

                self.levelHandler = onLevel
                self.stateHandler = onStateChange
                self.utteranceContinuation = continuation
                self.preRollChunks.removeAll()
                self.preRollSampleCount = 0
                self.activeChunks.removeAll()
                self.ambientSamples.removeAll()
                self.ambientRms = 0.005
                self.peakRms = 0
                self.speechMs = 0
                self.silenceMs = 0
                self.listenElapsedMs = 0
                self.utteranceElapsedMs = 0
                self.captureState = .listening

                DispatchQueue.main.async {
                    onStateChange(.listening)
                }
            }
        }
    }

    func abortUtterance() {
        audioQueue.async {
            self.finishUtterance(.aborted)
        }
    }

    func closeSession() {
        abortUtterance()
        if let eng = engine {
            eng.inputNode.removeTap(onBus: 0)
            eng.stop()
            engine = nil
        }
        isSessionOpen = false
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }

    private func trimPreRoll(sampleRate: Double) {
        let maxSamples = Int((sampleRate * preRollMs / 1000.0).rounded())
        while preRollSampleCount > maxSamples && preRollChunks.count > 1 {
            let dropped = preRollChunks.removeFirst()
            preRollSampleCount -= dropped.count
        }
    }

    private func finishUtterance(_ outcome: CaptureOutcome) {
        captureState = .standby
        activeChunks.removeAll()
        preRollChunks.removeAll()
        preRollSampleCount = 0
        let levelCb = levelHandler
        let cont = utteranceContinuation
        utteranceContinuation = nil
        levelHandler = nil
        stateHandler = nil

        DispatchQueue.main.async {
            levelCb?(0)
        }
        cont?.resume(returning: outcome)
    }

    private func handleIncomingChunk(_ chunk: [Float], sampleRate: Double) {
        guard captureState != .standby else { return }

        var rms: Float = 0
        vDSP_rmsqv(chunk, 1, &rms, vDSP_Length(chunk.count))
        let chunkMs = (Double(chunk.count) / sampleRate) * 1000.0

        let levelCb = levelHandler
        DispatchQueue.main.async {
            levelCb?(rms)
        }

        switch captureState {
        case .standby:
            return

        case .listening:
            listenElapsedMs += chunkMs
            preRollChunks.append(chunk)
            preRollSampleCount += chunk.count
            trimPreRoll(sampleRate: sampleRate)

            if listenElapsedMs <= ambientWarmupMs {
                ambientSamples.append(rms)
                let sum = ambientSamples.reduce(0, +)
                ambientRms = max(0.002, min(0.016, sum / Float(ambientSamples.count)))
            }

            let speechStartThresh = max(minSpeechStartThresh, ambientRms * 2.6)
            if rms >= speechStartThresh {
                speechMs += chunkMs
                if speechMs >= minSpeechMs {
                    captureState = .speaking
                    activeChunks = preRollChunks
                    preRollChunks.removeAll()
                    preRollSampleCount = 0
                    peakRms = rms
                    silenceMs = 0
                    utteranceElapsedMs = 0
                    let stateCb = stateHandler
                    DispatchQueue.main.async {
                        stateCb?(.speaking)
                    }
                }
            } else {
                speechMs = 0
            }

            if captureState == .listening && listenElapsedMs >= listenTimeoutMs {
                finishUtterance(.timeout)
            }

        case .speaking:
            activeChunks.append(chunk)
            utteranceElapsedMs += chunkMs
            if rms > peakRms { peakRms = rms }

            let stopThresh = max(ambientRms * 1.8, peakRms * 0.22)
            if rms < stopThresh {
                silenceMs += chunkMs
            } else {
                silenceMs = 0
            }

            if silenceMs >= trailingSilenceMs || utteranceElapsedMs >= maxUtteranceMs {
                let merged = activeChunks.flatMap { $0 }
                finishUtterance(.captured(samples: merged, sampleRate: sampleRate))
            }
        }
    }

    // MARK: - Playback (1.0x normal / 0.5x slow-motion)

    private var playbackEngine: AVAudioEngine?
    private var audioFilePlayer: AVAudioPlayer?
    private let speechSynthesizer = AVSpeechSynthesizer()

    func stopPlayback() {
        playerNode?.stop()
        playbackEngine?.stop()
        playbackEngine = nil
        playerNode = nil
        timePitchNode = nil
        audioFilePlayer?.stop()
        audioFilePlayer = nil
        if speechSynthesizer.isSpeaking {
            speechSynthesizer.stopSpeaking(at: .immediate)
        }
    }

    /// Plays bundled real-human audio (`<phraseId>.m4a` / `.wav`) if present,
    /// otherwise falls back cleanly to on-device AVSpeechSynthesizer.
    func playReference(phraseId: String, text: String, mode: PracticeMode, script: ChineseScript, slow: Bool = false) {
        guard !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return }
        stopPlayback()

        let session = AVAudioSession.sharedInstance()
        if !isSessionOpen {
            try? session.setCategory(.playback, mode: .default)
            try? session.setActive(true)
        }

        if let url = Bundle.main.url(forResource: phraseId, withExtension: "m4a")
            ?? Bundle.main.url(forResource: phraseId, withExtension: "wav"),
           let player = try? AVAudioPlayer(contentsOf: url) {
            player.enableRate = true
            player.rate = slow ? 0.55 : 1.0
            player.prepareToPlay()
            player.play()
            audioFilePlayer = player
            return
        }

        let utterance = AVSpeechUtterance(string: text)
        let langCode = mode == .ja ? "ja-JP" : (script == .simplified ? "zh-CN" : "zh-TW")
        utterance.voice = AVSpeechSynthesisVoice(language: langCode)
        utterance.rate = slow ? 0.30 : 0.48
        utterance.pitchMultiplier = 1.0
        speechSynthesizer.speak(utterance)
    }

    func play(samples: [Float], sampleRate: Double, rate: Float = 1.0) {
        guard !samples.isEmpty, sampleRate > 0 else { return }
        stopPlayback()

        let session = AVAudioSession.sharedInstance()
        try? session.setCategory(.playback, mode: .default)
        try? session.setActive(true)

        let eng = AVAudioEngine()
        let player = AVAudioPlayerNode()
        let timePitch = AVAudioUnitTimePitch()
        timePitch.rate = rate

        guard let format = AVAudioFormat(
            commonFormat: .pcmFormatFloat32,
            sampleRate: sampleRate,
            channels: 1,
            interleaved: false
        ),
        let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(samples.count)),
        let channelData = buffer.floatChannelData?[0] else { return }

        buffer.frameLength = AVAudioFrameCount(samples.count)
        samples.withUnsafeBufferPointer { ptr in
            if let base = ptr.baseAddress {
                channelData.update(from: base, count: samples.count)
            }
        }

        eng.attach(player)
        eng.attach(timePitch)
        eng.connect(player, to: timePitch, format: format)
        eng.connect(timePitch, to: eng.mainMixerNode, format: format)

        do {
            eng.prepare()
            try eng.start()
            player.scheduleBuffer(buffer, at: nil, options: []) { [weak self] in
                DispatchQueue.main.async {
                    if self?.playbackEngine === eng {
                        self?.stopPlayback()
                    }
                }
            }
            player.play()
            playbackEngine = eng
            playerNode = player
            timePitchNode = timePitch
        } catch {
            stopPlayback()
        }
    }
}
