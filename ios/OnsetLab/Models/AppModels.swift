import Foundation

enum PracticeMode: String, Codable, CaseIterable, Identifiable {
    case ja
    case zh

    var id: String { rawValue }
}

enum UILanguage: String, Codable, CaseIterable, Identifiable {
    case ja
    case zhTW = "zh-TW"

    var id: String { rawValue }
}

enum ReadingStyle: String, Codable, CaseIterable, Identifiable {
    case zhuyin
    case pinyin
    case both

    var id: String { rawValue }
}

enum ChineseScript: String, Codable, CaseIterable, Identifiable {
    case traditional
    case simplified

    var id: String { rawValue }
}

enum PhraseVerdict: String, Codable, CaseIterable {
    case clear
    case close
    case habit

    static func from(nativeScore: Int) -> PhraseVerdict {
        if nativeScore >= 58 { return .clear }
        if nativeScore >= 42 { return .close }
        return .habit
    }
}

enum SessionRank: String, Codable, CaseIterable {
    case S
    case A
    case B
    case C

    static func from(clearCount: Int, total: Int, avgNative: Int) -> SessionRank {
        guard total > 0 else { return .C }
        if clearCount >= total { return .S }
        if clearCount >= max(1, total - 1) || (clearCount == 3 && avgNative >= 66) { return .A }
        if clearCount >= 2 { return .B }
        return .C
    }
}

enum OnsetType: String, Codable, CaseIterable, Identifiable {
    case plosive
    case vowel

    var id: String { rawValue }
}

enum MicState: Equatable {
    case idle
    case listening
    case speaking
    case advancing
}

enum AppTab: Int, Hashable {
    case diagnosis = 0
    case practice = 1
    case history = 2
}

struct PhraseItem: Identifiable, Codable, Hashable {
    let id: String
    let mode: PracticeMode
    let packId: String
    let group: String
    let onsetType: OnsetType
    let text: String
    var textSimplified: String? = nil
    let pinyin: String
    let zhuyin: String?
    let meaningJa: String?
    let meaningZhTw: String?
    var isCustom: Bool = false

    func displayText(script: ChineseScript) -> String {
        if mode == .zh && script == .simplified {
            return textSimplified ?? text
        }
        return text
    }

    func hasZhuyin() -> Bool {
        !(zhuyin ?? "").isEmpty
    }

    func reading(for style: ReadingStyle) -> String {
        if mode == .ja {
            return pinyin
        }
        switch style {
        case .zhuyin:
            return zhuyin ?? pinyin
        case .pinyin:
            return pinyin
        case .both:
            if let zhuyin, !zhuyin.isEmpty, !pinyin.isEmpty {
                return "\(zhuyin)  /  \(pinyin)"
            }
            return zhuyin ?? pinyin
        }
    }

    func meaning(for lang: UILanguage) -> String {
        switch lang {
        case .ja:
            return meaningJa ?? ""
        case .zhTW:
            return meaningZhTw ?? ""
        }
    }
}

struct PhrasePack: Identifiable, Hashable {
    let id: String
    let mode: PracticeMode
    let titleJa: String
    let titleZhTw: String
    let phrases: [PhraseItem]

    func title(for lang: UILanguage) -> String {
        lang == .ja ? titleJa : titleZhTw
    }
}

struct ZhuyinContrastNote: Identifiable {
    let id: String
    let zhuyinPair: String
    let pinyinPair: String
    let groupLabel: String
    let exampleZh: String
    let exampleZhuyin: String
    let examplePinyin: String
    let jpNoteJa: String
    let jpNoteZhTw: String
}

struct WaveformBucket: Codable, Hashable {
    let min: Float
    let max: Float
}

struct EnvelopePoint: Codable, Hashable {
    let tMs: Double
    let value: Float
}

struct OnsetZoomData: Codable, Hashable {
    let waveform: [WaveformBucket]
    let envelope: [EnvelopePoint]
    let riseStartMs: Double
    let riseEndMs: Double
    let startMs: Double
    let endMs: Double
}

struct OnsetMetrics: Codable, Hashable {
    let riseTimeMs: Double
    let maxAttackSlope: Double
    let earlyEnergyRatio: Double
    let onsetEdgeRatio: Double
    let aspirationMs: Double
    let onsetScore: Int
    let phraseScore: Int
}

struct OnsetAnalysisResult: Codable, Hashable {
    let onsetType: OnsetType
    let tightnessScore: Int
    let rawScore: Double
    let metrics: OnsetMetrics
    let zoom: OnsetZoomData
    let onsetSample: Int
    let sampleRate: Double
}

struct TakeResult: Identifiable {
    let id: String
    let phrase: PhraseItem
    let samples: [Float]
    let sampleRate: Double
    var analysis: OnsetAnalysisResult

    var nativeScore: Int {
        switch phrase.mode {
        case .ja:
            return max(0, min(100, 100 - analysis.tightnessScore))
        case .zh:
            return max(0, min(100, analysis.tightnessScore))
        }
    }

    var verdict: PhraseVerdict {
        PhraseVerdict.from(nativeScore: nativeScore)
    }
}

struct RecordedPhraseScore: Identifiable, Codable, Hashable {
    let id: String
    let phraseId: String
    let text: String
    let group: String
    let onsetType: OnsetType
    let nativeScore: Int
    let tightnessScore: Int

    var verdict: PhraseVerdict {
        PhraseVerdict.from(nativeScore: nativeScore)
    }
}

struct DiagnosisRecord: Identifiable, Codable, Hashable {
    let id: String
    let date: Date
    let mode: PracticeMode
    let packId: String
    let packTitle: String
    let avgNativeScore: Int
    let avgTightness: Int
    let items: [RecordedPhraseScore]
    let isDemo: Bool

    var clearCount: Int {
        items.filter { $0.verdict == .clear }.count
    }

    var rank: SessionRank {
        SessionRank.from(clearCount: clearCount, total: max(1, items.count), avgNative: avgNativeScore)
    }
}

struct ReferenceSet {
    let id: String
    let mode: PracticeMode
    let avgNativeScore: Int
    let byPhraseId: [String: OnsetAnalysisResult]
}
