import Foundation
import Observation
import SwiftUI
import UIKit

@MainActor
@Observable
final class AppStore {
    // Persisted preferences
    var mode: PracticeMode = .ja
    var lang: UILanguage = .ja {
        didSet { savePref(lang.rawValue, forKey: Keys.lang) }
    }
    var readingStyle: ReadingStyle = .both {
        didSet { savePref(readingStyle.rawValue, forKey: Keys.readingStyle) }
    }
    var chineseScript: ChineseScript = .traditional {
        didSet { savePref(chineseScript.rawValue, forKey: Keys.chineseScript) }
    }
    var calibrationOffset: Int = 0 {
        didSet {
            let clamped = max(-20, min(20, calibrationOffset))
            if clamped != calibrationOffset {
                calibrationOffset = clamped
                return
            }
            UserDefaults.standard.set(calibrationOffset, forKey: Keys.calibration)
            reanalyzeCurrentTakes()
        }
    }

    // Navigation & Sheets
    var selectedTab: AppTab = .diagnosis
    var showSettingsSheet = false

    // Diagnosis Session State
    var selectedPackId: String = "ja-daily"
    var sessionPhrases: [PhraseItem] = PhraseCatalog.jaPacks[0].phrases
    var isSummary = false
    var stepIndex = 0
    var takes: [TakeResult] = []
    var isDemoRun = false
    var currentRunId: String = ""
    var expandedIndex: Int?
    var referenceSet: ReferenceSet?

    // Live Mic State
    var micState: MicState = .idle
    var liveRms: Float = 0
    var stepFeedbackText: String?
    var stepFeedbackGood = true
    var errorMessage: String?

    // Practice / Custom Phrases
    var customPhrases: [PhraseItem] = []
    var practiceTake: TakeResult?
    var practiceMicState: MicState = .idle
    var practiceActivePhraseId: String?

    // History
    var history: [DiagnosisRecord] = []

    // Internals
    let audio = AudioSessionEngine()
    private var sessionTask: Task<Void, Never>?
    private var practiceTask: Task<Void, Never>?
    private var sessionActive = false

    private enum Keys {
        static let lang = "onsetlab_ios_lang"
        static let readingStyle = "onsetlab_ios_reading_style_v2"
        static let chineseScript = "onsetlab_ios_zh_script"
        static let calibration = "onsetlab_ios_calibration"
        static let customPhrases = "onsetlab_ios_custom_phrases"
        static let history = "onsetlab_ios_history"
    }

    var s: LocalizedStrings { LocalizedStrings.get(lang) }

    init() {
        if let raw = UserDefaults.standard.string(forKey: Keys.lang),
           let saved = UILanguage(rawValue: raw) {
            lang = saved
        }
        if let raw = UserDefaults.standard.string(forKey: Keys.readingStyle),
           let saved = ReadingStyle(rawValue: raw) {
            readingStyle = saved
        }
        if let raw = UserDefaults.standard.string(forKey: Keys.chineseScript),
           let saved = ChineseScript(rawValue: raw) {
            chineseScript = saved
        }
        calibrationOffset = max(-20, min(20, UserDefaults.standard.integer(forKey: Keys.calibration)))
        loadCustomPhrases()
        loadHistory()
        applyPackSelection(packId: PhraseCatalog.jaPacks[0].id)
    }

    private func savePref(_ value: String, forKey key: String) {
        UserDefaults.standard.set(value, forKey: key)
    }

    func setUILanguage(_ next: UILanguage) {
        lang = next
        if next == .zhTW {
            chineseScript = .traditional
            readingStyle = .zhuyin
        } else if readingStyle == .zhuyin {
            readingStyle = .both
        }
    }

    func toggleUILanguage() {
        setUILanguage(lang == .ja ? .zhTW : .ja)
    }

    func selectStep(_ index: Int) {
        guard micState == .idle, takes.isEmpty, sessionPhrases.indices.contains(index) else { return }
        stepIndex = index
    }

    func setChineseScript(_ script: ChineseScript) {
        chineseScript = script
        if script == .simplified {
            readingStyle = .pinyin
        } else {
            readingStyle = (lang == .zhTW ? .zhuyin : .both)
        }
    }

    func effectiveReadingStyle(for mode: PracticeMode) -> ReadingStyle {
        if mode == .zh && chineseScript == .simplified {
            return .pinyin
        }
        return readingStyle
    }

    // MARK: - Pack & Mode Management

    func availablePacks(for targetMode: PracticeMode) -> [PhrasePack] {
        PhraseCatalog.packs(for: targetMode)
    }

    func customPhrases(for targetMode: PracticeMode) -> [PhraseItem] {
        customPhrases.filter { $0.mode == targetMode }
    }

    func hasCustomPack(for targetMode: PracticeMode) -> Bool {
        customPhrases(for: targetMode).count >= 5
    }

    func switchMode(_ newMode: PracticeMode) {
        guard newMode != mode else { return }
        pauseSession()
        mode = newMode
        let defaultPack = PhraseCatalog.packs(for: newMode)[0].id
        applyPackSelection(packId: defaultPack)
    }

    func selectPack(_ packId: String) {
        guard packId != selectedPackId || isSummary else { return }
        pauseSession()
        applyPackSelection(packId: packId)
    }

    private func applyPackSelection(packId: String) {
        selectedPackId = packId
        if packId == PhraseCatalog.randomPackId {
            sessionPhrases = PhraseCatalog.randomFive(for: mode)
        } else if packId == PhraseCatalog.customPackId {
            let custom = customPhrases(for: mode)
            sessionPhrases = Array(custom.prefix(5))
        } else if let pack = PhraseCatalog.packs(for: mode).first(where: { $0.id == packId }) {
            sessionPhrases = pack.phrases
        } else {
            sessionPhrases = PhraseCatalog.packs(for: mode)[0].phrases
        }
        resetSessionInternal()
    }

    func activePackTitle() -> String {
        if selectedPackId == PhraseCatalog.randomPackId {
            return s.packRandom
        }
        if selectedPackId == PhraseCatalog.customPackId {
            return s.packCustom
        }
        return PhraseCatalog.packs(for: mode).first(where: { $0.id == selectedPackId })?.title(for: lang) ?? ""
    }

    func restartSession() {
        pauseSession()
        if selectedPackId == PhraseCatalog.randomPackId {
            sessionPhrases = PhraseCatalog.randomFive(for: mode)
        }
        resetSessionInternal()
    }

    private func resetSessionInternal() {
        audio.stopPlayback()
        isSummary = false
        stepIndex = 0
        takes = []
        isDemoRun = false
        expandedIndex = nil
        currentRunId = ""
        stepFeedbackText = nil
        errorMessage = nil
        micState = .idle
        liveRms = 0
    }

    // MARK: - Hands-Free 5-Phrase Session

    func toggleSessionMic() {
        if micState == .idle {
            startHandsFreeSession()
        } else {
            pauseSession()
        }
    }

    func pauseSession() {
        sessionActive = false
        sessionTask?.cancel()
        sessionTask = nil
        audio.closeSession()
        micState = .idle
        liveRms = 0
    }

    private func startHandsFreeSession() {
        guard !sessionActive, !isSummary, !sessionPhrases.isEmpty else { return }
        errorMessage = nil
        audio.stopPlayback()
        sessionActive = true
        micState = .listening

        let impact = UIImpactFeedbackGenerator(style: .light)
        impact.impactOccurred()

        sessionTask = Task { [weak self] in
            guard let self else { return }
            do {
                try await self.audio.openSession()
            } catch AudioEngineError.micDenied {
                self.sessionActive = false
                self.micState = .idle
                self.errorMessage = self.s.errMicDenied
                return
            } catch {
                self.sessionActive = false
                self.micState = .idle
                self.errorMessage = self.s.errAudio
                return
            }

            while self.sessionActive && !Task.isCancelled && self.stepIndex < self.sessionPhrases.count {
                self.micState = .listening
                self.liveRms = 0

                let outcome = await self.audio.captureUtterance(
                    onLevel: { rms in
                        self.liveRms = rms
                    },
                    onStateChange: { next in
                        guard self.sessionActive else { return }
                        self.micState = next
                    }
                )

                guard self.sessionActive, !Task.isCancelled else { break }

                switch outcome {
                case .aborted:
                    self.sessionActive = false
                    break

                case .timeout:
                    self.pauseSession()
                    self.errorMessage = self.s.errTimeout
                    break

                case let .captured(samples, sampleRate):
                    let phrase = self.sessionPhrases[self.stepIndex]
                    guard let analysis = OnsetAnalyzer.analyze(
                        samples: samples,
                        sampleRate: sampleRate,
                        onsetType: phrase.onsetType,
                        calibrationOffset: self.calibrationOffset
                    ) else {
                        self.errorMessage = self.s.errNoiseOrShort
                        continue
                    }

                    self.errorMessage = nil
                    let take = TakeResult(
                        id: UUID().uuidString,
                        phrase: phrase,
                        samples: samples,
                        sampleRate: sampleRate,
                        analysis: analysis
                    )
                    if self.stepIndex < self.takes.count {
                        self.takes[self.stepIndex] = take
                    } else {
                        self.takes.append(take)
                    }

                    let notify = UINotificationFeedbackGenerator()
                    notify.notificationOccurred(.success)

                    self.stepFeedbackText = self.verdictLabel(take.verdict, for: phrase.mode)
                    self.stepFeedbackGood = take.verdict == .clear
                    self.micState = .advancing
                    self.liveRms = 0

                    try? await Task.sleep(nanoseconds: 720_000_000)
                    guard self.sessionActive, !Task.isCancelled else { break }
                    self.stepFeedbackText = nil

                    if self.stepIndex + 1 >= self.sessionPhrases.count {
                        self.sessionActive = false
                        self.audio.closeSession()
                        self.micState = .idle
                        self.isDemoRun = false
                        self.currentRunId = UUID().uuidString
                        self.expandedIndex = nil
                        self.isSummary = true
                        self.persistCurrentRecord()
                        break
                    } else {
                        self.stepIndex += 1
                    }
                }
            }
        }
    }

    // MARK: - Single-Phrase Free Practice

    func togglePracticeRecord(for phrase: PhraseItem) {
        if practiceMicState != .idle {
            practiceTask?.cancel()
            practiceTask = nil
            audio.closeSession()
            practiceMicState = .idle
            practiceActivePhraseId = nil
            liveRms = 0
            return
        }

        pauseSession()
        errorMessage = nil
        practiceActivePhraseId = phrase.id
        practiceMicState = .listening

        practiceTask = Task { [weak self] in
            guard let self else { return }
            do {
                try await self.audio.openSession()
            } catch AudioEngineError.micDenied {
                self.practiceMicState = .idle
                self.practiceActivePhraseId = nil
                self.errorMessage = self.s.errMicDenied
                return
            } catch {
                self.practiceMicState = .idle
                self.practiceActivePhraseId = nil
                self.errorMessage = self.s.errAudio
                return
            }

            let outcome = await self.audio.captureUtterance(
                onLevel: { rms in
                    self.liveRms = rms
                },
                onStateChange: { next in
                    self.practiceMicState = next
                }
            )

            self.audio.closeSession()
            self.practiceMicState = .idle
            self.liveRms = 0

            guard case let .captured(samples, sampleRate) = outcome else {
                if case .timeout = outcome {
                    self.errorMessage = self.s.errTimeout
                }
                return
            }

            guard let analysis = OnsetAnalyzer.analyze(
                samples: samples,
                sampleRate: sampleRate,
                onsetType: phrase.onsetType,
                calibrationOffset: self.calibrationOffset
            ) else {
                self.errorMessage = self.s.errNoiseOrShort
                return
            }

            UINotificationFeedbackGenerator().notificationOccurred(.success)
            self.practiceTake = TakeResult(
                id: UUID().uuidString,
                phrase: phrase,
                samples: samples,
                sampleRate: sampleRate,
                analysis: analysis
            )
        }
    }

    // MARK: - Demo Preview

    func runDemoSet(targetMode: PracticeMode) {
        pauseSession()
        mode = targetMode
        let phrases = PhraseCatalog.packs(for: targetMode)[0].phrases
        sessionPhrases = phrases
        selectedPackId = PhraseCatalog.packs(for: targetMode)[0].id

        let pattern: [SyntheticWaveType] = targetMode == .ja
            ? [.jpPhrase, .jpPlosive, .zhPhrase, .jpPhrase, .naturalSoft]
            : [.zhPhrase, .zhPlosive, .jpPhrase, .zhPhrase, .tight]

        takes = phrases.enumerated().compactMap { idx, phrase in
            let wave = OnsetAnalyzer.generateSyntheticWave(type: pattern[idx])
            guard let analysis = OnsetAnalyzer.analyze(
                samples: wave,
                sampleRate: 44100,
                onsetType: phrase.onsetType,
                calibrationOffset: calibrationOffset
            ) else { return nil }
            return TakeResult(
                id: UUID().uuidString,
                phrase: phrase,
                samples: wave,
                sampleRate: 44100,
                analysis: analysis
            )
        }

        isDemoRun = true
        isSummary = true
        currentRunId = "demo-\(UUID().uuidString)"
        expandedIndex = nil
        showSettingsSheet = false
        selectedTab = .diagnosis
    }

    // MARK: - Summary Metrics & Insights

    func verdictLabel(_ verdict: PhraseVerdict, for targetMode: PracticeMode) -> String {
        switch verdict {
        case .clear: return s.verdictClear
        case .close: return s.verdictClose
        case .habit: return targetMode == .ja ? s.verdictHabitJa : s.verdictHabitZh
        }
    }

    func summaryStats() -> (clearCount: Int, total: Int, rank: SessionRank, avgNative: Int, avgTightness: Int, bestIdx: Int, watchIdx: Int) {
        guard !takes.isEmpty else { return (0, 5, .C, 0, 50, 0, 0) }
        let total = takes.count
        let clearCount = takes.filter { $0.verdict == .clear }.count
        let avgNative = Int((Double(takes.reduce(0) { $0 + $1.nativeScore }) / Double(total)).rounded())
        let avgTightness = Int((Double(takes.reduce(0) { $0 + $1.analysis.tightnessScore }) / Double(total)).rounded())
        let rank = SessionRank.from(clearCount: clearCount, total: total, avgNative: avgNative)

        var bestIdx = 0
        var watchIdx = 0
        for i in 1..<takes.count {
            if takes[i].nativeScore > takes[bestIdx].nativeScore { bestIdx = i }
            if takes[i].nativeScore < takes[watchIdx].nativeScore { watchIdx = i }
        }
        return (clearCount, total, rank, avgNative, avgTightness, bestIdx, watchIdx)
    }

    func packBestClearCount(packId: String, mode: PracticeMode) -> Int? {
        let matching = history.filter { $0.mode == mode && $0.packId == packId && !$0.isDemo }
        return matching.map(\.clearCount).max()
    }

    func progressBadgeText(clearCount: Int, total: Int) -> String? {
        if clearCount >= total {
            return s.perfectHint
        }
        if !isDemoRun {
            let previousRuns = history.filter {
                $0.mode == mode && $0.packId == selectedPackId && !$0.isDemo && $0.id != currentRunId
            }
            if let bestPrev = previousRuns.map(\.clearCount).max(), clearCount > bestPrev {
                return s.newBestBadge
            }
            if let last = previousRuns.first {
                let diff = clearCount - last.clearCount
                if diff > 0 {
                    return s.prevDiffUp.replacingOccurrences(of: "{diff}", with: "\(diff)")
                }
                if diff == 0 {
                    return s.prevDiffSame.replacingOccurrences(of: "{prev}", with: "\(last.clearCount)")
                }
            }
        }
        if clearCount == max(1, total - 1) {
            return s.almostHint
        }
        return nil
    }

    func tier(for avgNative: Int) -> String {
        if mode == .ja {
            if avgNative >= 78 { return s.tierJaNative }
            if avgNative >= 58 { return s.tierJaNatural }
            if avgNative >= 42 { return s.tierJaMid }
            return s.tierJaOther
        }
        if avgNative >= 75 { return s.tierZhNative }
        if avgNative >= 58 { return s.tierZhNatural }
        if avgNative >= 42 { return s.tierZhMid }
        return s.tierZhOther
    }

    func buildInsight(best: TakeResult, watch: TakeResult) -> String {
        let bestText = best.phrase.displayText(script: chineseScript)
        let watchText = watch.phrase.displayText(script: chineseScript)

        if watch.verdict == .clear {
            return (mode == .ja ? s.insightJaGood : s.insightZhGood)
                .replacingOccurrences(of: "{best}", with: bestText)
        }

        if mode == .ja {
            let tpl = watch.phrase.onsetType == .vowel ? s.coachJaVowel : s.coachJaPlosive
            return tpl.replacingOccurrences(of: "{watch}", with: watchText)
        } else {
            let tpl = watch.phrase.onsetType == .vowel ? s.coachZhVowel : s.coachZhPlosive
            return tpl.replacingOccurrences(of: "{watch}", with: watchText)
        }
    }

    func refCompareText(avgNative: Int) -> String? {
        guard let ref = referenceSet, ref.mode == mode, ref.id != currentRunId else {
            return nil
        }
        let diff = abs(avgNative - ref.avgNativeScore)
        return diff <= 8 ? s.refCompareSame : s.refCompareDiff
    }

    func toggleReferenceSet() {
        guard !takes.isEmpty else { return }
        if let ref = referenceSet, ref.id == currentRunId {
            referenceSet = nil
            return
        }
        let stats = summaryStats()
        var map: [String: OnsetAnalysisResult] = [:]
        for take in takes {
            map[take.phrase.id] = take.analysis
        }
        referenceSet = ReferenceSet(
            id: currentRunId,
            mode: mode,
            avgNativeScore: stats.avgNative,
            byPhraseId: map
        )
        UIImpactFeedbackGenerator(style: .medium).impactOccurred()
    }

    var isCurrentReference: Bool {
        referenceSet?.id == currentRunId && !currentRunId.isEmpty
    }

    private func reanalyzeCurrentTakes() {
        for i in takes.indices {
            if let updated = OnsetAnalyzer.analyze(
                samples: takes[i].samples,
                sampleRate: takes[i].sampleRate,
                onsetType: takes[i].phrase.onsetType,
                calibrationOffset: calibrationOffset
            ) {
                takes[i].analysis = updated
            }
        }
        if let pt = practiceTake,
           let updated = OnsetAnalyzer.analyze(
               samples: pt.samples,
               sampleRate: pt.sampleRate,
               onsetType: pt.phrase.onsetType,
               calibrationOffset: calibrationOffset
           ) {
            practiceTake?.analysis = updated
        }
    }

    // MARK: - Playback & Reference Audio

    func play(take: TakeResult, rate: Float = 1.0) {
        audio.play(samples: take.samples, sampleRate: take.sampleRate, rate: rate)
    }

    func playReference(for phrase: PhraseItem, slow: Bool = false) {
        if micState != .idle {
            pauseSession()
        }
        if practiceMicState != .idle {
            practiceTask?.cancel()
            practiceTask = nil
            audio.closeSession()
            practiceMicState = .idle
            practiceActivePhraseId = nil
            liveRms = 0
        }
        audio.playReference(
            phraseId: phrase.id,
            text: phrase.displayText(script: chineseScript),
            mode: phrase.mode,
            script: chineseScript,
            slow: slow
        )
    }

    func playReferenceText(_ text: String, mode: PracticeMode, slow: Bool = false) {
        if micState != .idle { pauseSession() }
        audio.playReference(
            phraseId: "note-\(text)",
            text: text,
            mode: mode,
            script: chineseScript,
            slow: slow
        )
    }

    // MARK: - Custom Phrases Persistence

    func addCustomPhrase(text: String, zhuyin: String, pinyin: String, onsetType: OnsetType) {
        let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return }
        let item = PhraseItem(
            id: "custom-\(UUID().uuidString)",
            mode: mode,
            packId: PhraseCatalog.customPackId,
            group: onsetType == .vowel ? "vowel" : "k",
            onsetType: onsetType,
            text: trimmed,
            pinyin: pinyin.trimmingCharacters(in: .whitespacesAndNewlines),
            zhuyin: zhuyin.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? nil : zhuyin.trimmingCharacters(in: .whitespacesAndNewlines),
            meaningJa: nil,
            meaningZhTw: nil,
            isCustom: true
        )
        customPhrases.insert(item, at: 0)
        saveCustomPhrases()
    }

    func deleteCustomPhrase(_ item: PhraseItem) {
        customPhrases.removeAll { $0.id == item.id }
        if practiceTake?.phrase.id == item.id {
            practiceTake = nil
        }
        saveCustomPhrases()
    }

    private func loadCustomPhrases() {
        guard let data = UserDefaults.standard.data(forKey: Keys.customPhrases),
              let decoded = try? JSONDecoder().decode([PhraseItem].self, from: data) else { return }
        customPhrases = decoded
    }

    private func saveCustomPhrases() {
        if let data = try? JSONEncoder().encode(customPhrases) {
            UserDefaults.standard.set(data, forKey: Keys.customPhrases)
        }
    }

    // MARK: - History Persistence

    private func persistCurrentRecord() {
        let stats = summaryStats()
        let items = takes.map {
            RecordedPhraseScore(
                id: $0.id,
                phraseId: $0.phrase.id,
                text: $0.phrase.displayText(script: chineseScript),
                group: $0.phrase.group,
                onsetType: $0.phrase.onsetType,
                nativeScore: $0.nativeScore,
                tightnessScore: $0.analysis.tightnessScore
            )
        }
        let record = DiagnosisRecord(
            id: currentRunId,
            date: Date(),
            mode: mode,
            packId: selectedPackId,
            packTitle: activePackTitle(),
            avgNativeScore: stats.avgNative,
            avgTightness: stats.avgTightness,
            items: items,
            isDemo: isDemoRun
        )
        history.insert(record, at: 0)
        if history.count > 50 {
            history = Array(history.prefix(50))
        }
        saveHistory()
    }

    func clearHistory() {
        history.removeAll()
        saveHistory()
    }

    func groupAverages(for targetMode: PracticeMode) -> [(group: String, cleared: Int, count: Int)] {
        let groups = ["k", "t", "p", "ch", "vowel"]
        let items = history.filter { $0.mode == targetMode && !$0.isDemo }.flatMap(\.items)
        return groups.compactMap { g in
            let matching = items.filter { $0.group == g }
            guard !matching.isEmpty else { return nil }
            let cleared = matching.filter { $0.verdict == .clear }.count
            return (g, cleared, matching.count)
        }
    }

    private func loadHistory() {
        guard let data = UserDefaults.standard.data(forKey: Keys.history),
              let decoded = try? JSONDecoder().decode([DiagnosisRecord].self, from: data) else { return }
        history = decoded
    }

    private func saveHistory() {
        if let data = try? JSONEncoder().encode(history) {
            UserDefaults.standard.set(data, forKey: Keys.history)
        }
    }
}
