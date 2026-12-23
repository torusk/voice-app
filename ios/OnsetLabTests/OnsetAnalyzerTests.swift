import Foundation

private let sr: Double = 44100
private var passed = 0
private var failed = 0

private func check(_ name: String, _ condition: Bool, _ detail: String = "") {
    if condition {
        print("PASS: \(name)")
        passed += 1
    } else {
        print("FAIL: \(name) \(detail)")
        failed += 1
    }
}

private func scale(_ samples: [Float], _ gain: Float) -> [Float] {
    samples.map { $0 * gain }
}

private func padLeadingSilence(_ samples: [Float], seconds: Double) -> [Float] {
    Array(repeating: 0 as Float, count: Int((seconds * sr).rounded())) + samples
}

@main
struct OnsetAnalyzerTestRunner {
    static func main() {
        let soft = OnsetAnalyzer.generateSyntheticWave(type: .soft, sampleRate: sr)
        let natSoft = OnsetAnalyzer.generateSyntheticWave(type: .naturalSoft, sampleRate: sr)
        let tight = OnsetAnalyzer.generateSyntheticWave(type: .tight, sampleRate: sr)
        let jpP = OnsetAnalyzer.generateSyntheticWave(type: .jpPlosive, sampleRate: sr)
        let zhP = OnsetAnalyzer.generateSyntheticWave(type: .zhPlosive, sampleRate: sr)
        let jpPh = OnsetAnalyzer.generateSyntheticWave(type: .jpPhrase, sampleRate: sr)
        let zhPh = OnsetAnalyzer.generateSyntheticWave(type: .zhPhrase, sampleRate: sr)

        // Vowel tests
        let rSoft = OnsetAnalyzer.analyze(samples: soft, sampleRate: sr, onsetType: .vowel)
        let rNat = OnsetAnalyzer.analyze(samples: natSoft, sampleRate: sr, onsetType: .vowel)
        let rTight = OnsetAnalyzer.analyze(samples: tight, sampleRate: sr, onsetType: .vowel)

        check("vowel soft <= 25", (rSoft?.tightnessScore ?? 999) <= 25, "got \(String(describing: rSoft?.tightnessScore))")
        check("vowel naturalSoft <= 42", (rNat?.tightnessScore ?? 999) <= 42, "got \(String(describing: rNat?.tightnessScore))")
        check("vowel tight >= 68", (rTight?.tightnessScore ?? -1) >= 68, "got \(String(describing: rTight?.tightnessScore))")
        check("vowel separation tight - soft >= 45", ((rTight?.tightnessScore ?? 0) - (rSoft?.tightnessScore ?? 100)) >= 45)
        check("vowel separation tight - naturalSoft >= 28", ((rTight?.tightnessScore ?? 0) - (rNat?.tightnessScore ?? 100)) >= 28)

        // Silence rejection
        let silence = [Float](repeating: 0, count: Int(sr))
        check("silence rejected", OnsetAnalyzer.analyze(samples: silence, sampleRate: sr) == nil)

        // Amplitude scaling & leading silence invariance (vowel)
        for (label, wave) in [("soft", soft), ("naturalSoft", natSoft), ("tight", tight)] {
            let base = OnsetAnalyzer.analyze(samples: wave, sampleRate: sr, onsetType: .vowel)!
            let q = OnsetAnalyzer.analyze(samples: scale(wave, 0.35), sampleRate: sr, onsetType: .vowel)!
            let l = OnsetAnalyzer.analyze(samples: scale(wave, 1.8), sampleRate: sr, onsetType: .vowel)!
            let p2 = OnsetAnalyzer.analyze(samples: padLeadingSilence(wave, seconds: 0.2), sampleRate: sr, onsetType: .vowel)!
            let p6 = OnsetAnalyzer.analyze(samples: padLeadingSilence(wave, seconds: 0.6), sampleRate: sr, onsetType: .vowel)!
            check("\(label) amp invariance", abs(q.tightnessScore - base.tightnessScore) <= 3 && abs(l.tightnessScore - base.tightnessScore) <= 3)
            check("\(label) silence invariance", abs(p2.tightnessScore - base.tightnessScore) <= 3 && abs(p6.tightnessScore - base.tightnessScore) <= 3)
        }

        // Calibration clamping
        let calPlus = OnsetAnalyzer.analyze(samples: soft, sampleRate: sr, onsetType: .vowel, calibrationOffset: 10)!
        let calMax = OnsetAnalyzer.analyze(samples: tight, sampleRate: sr, onsetType: .vowel, calibrationOffset: 20)!
        check("calibration offset & clamp", calPlus.tightnessScore == min(100, Int((rSoft!.rawScore + 10).rounded())) && calMax.tightnessScore <= 100)

        // Plosive tests
        let rJpP = OnsetAnalyzer.analyze(samples: jpP, sampleRate: sr, onsetType: .plosive)
        let rZhP = OnsetAnalyzer.analyze(samples: zhP, sampleRate: sr, onsetType: .plosive)
        check("plosive jpPlosive <= 42", (rJpP?.tightnessScore ?? 999) <= 42, "got \(String(describing: rJpP?.tightnessScore))")
        check("plosive zhPlosive >= 68", (rZhP?.tightnessScore ?? -1) >= 68, "got \(String(describing: rZhP?.tightnessScore))")
        check("plosive separation >= 30", ((rZhP?.tightnessScore ?? 0) - (rJpP?.tightnessScore ?? 100)) >= 30)

        // Whole-phrase hybrid tests
        let rJpPh = OnsetAnalyzer.analyze(samples: jpPh, sampleRate: sr, onsetType: .plosive)
        let rZhPh = OnsetAnalyzer.analyze(samples: zhPh, sampleRate: sr, onsetType: .plosive)
        check("phrase jpPhrase <= 42", (rJpPh?.tightnessScore ?? 999) <= 42, "got \(String(describing: rJpPh?.tightnessScore))")
        check("phrase zhPhrase >= 68", (rZhPh?.tightnessScore ?? -1) >= 68, "got \(String(describing: rZhPh?.tightnessScore))")
        check("phrase separation >= 32", ((rZhPh?.tightnessScore ?? 0) - (rJpPh?.tightnessScore ?? 100)) >= 32)

        // Ultra-short click rejection
        var click = [Float](repeating: 0, count: Int(sr))
        for i in 0..<Int(sr * 0.04) {
            click[Int(sr * 0.2) + i] = Float(sin(2.0 * Double.pi * 400.0 * Double(i) / sr)) * 0.5
        }
        check("ultra-short click rejected", OnsetAnalyzer.analyze(samples: click, sampleRate: sr) == nil)

        // Pure unvoiced broadband noise rejection
        var state: UInt32 = 12345
        var whiteNoise = [Float](repeating: 0, count: Int(sr))
        for i in 0..<whiteNoise.count {
            state = state &* 1664525 &+ 1013904223
            whiteNoise[i] = (Float(state >> 16) / 32768.0 - 1.0) * 0.25
        }
        check("unvoiced noise rejected", OnsetAnalyzer.analyze(samples: whiteNoise, sampleRate: sr) == nil)

        // Verdict & rank boundaries
        check("verdict thresholds", PhraseVerdict.from(nativeScore: 60) == .clear && PhraseVerdict.from(nativeScore: 50) == .close && PhraseVerdict.from(nativeScore: 30) == .habit)
        check("rank thresholds", SessionRank.from(clearCount: 5, total: 5, avgNative: 75) == .S && SessionRank.from(clearCount: 4, total: 5, avgNative: 65) == .A && SessionRank.from(clearCount: 2, total: 5, avgNative: 50) == .B && SessionRank.from(clearCount: 0, total: 5, avgNative: 30) == .C)

        // Catalog count check
        check("catalog has 20 JP + 20 ZH phrases", PhraseCatalog.allPhrases(for: .ja).count == 20 && PhraseCatalog.allPhrases(for: .zh).count == 20)
        check("all ZH phrases have Zhuyin", PhraseCatalog.allPhrases(for: .zh).allSatisfy { !($0.zhuyin ?? "").isEmpty })
        check("all ZH phrases have Simplified text", PhraseCatalog.allPhrases(for: .zh).allSatisfy { !($0.textSimplified ?? "").isEmpty })

        print("\nSummary: \(passed) passed, \(failed) failed")
        if failed > 0 { exit(1) }
    }
}
