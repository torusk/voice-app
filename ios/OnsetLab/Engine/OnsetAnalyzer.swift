import Accelerate
import Foundation

enum SyntheticWaveType: String, CaseIterable {
    case soft
    case naturalSoft
    case tight
    case jpPlosive
    case zhPlosive
    case jpPhrase
    case zhPhrase
}

enum OnsetAnalyzer {
    private static let windowMs: Double = 10
    private static let hopMs: Double = 2
    private static let minPeakRms: Float = 0.012
    private static let minSnr: Float = 3.5
    private static let sustainMs: Double = 30
    private static let initialPeakSearchMs: Double = 220
    private static let maxLookbackMs: Double = 200
    private static let zoomPreMs: Double = 30
    private static let zoomPostMs: Double = 180
    private static let waveformBuckets: Int = 210

    private static func clamp(_ v: Double, _ lo: Double, _ hi: Double) -> Double {
        max(lo, min(hi, v))
    }

    private static func clampFloat(_ v: Float, _ lo: Float, _ hi: Float) -> Float {
        max(lo, min(hi, v))
    }

    private static func removeDcOffset(_ raw: [Float]) -> [Float] {
        guard !raw.isEmpty else { return [] }
        var mean: Float = 0
        vDSP_meanv(raw, 1, &mean, vDSP_Length(raw.count))
        var negMean = -mean
        var out = [Float](repeating: 0, count: raw.count)
        vDSP_vsadd(raw, 1, &negMean, &out, 1, vDSP_Length(raw.count))
        return out
    }

    private struct FrameFeatures {
        let env: [Float]
        let zcr: [Float]
        let hfRatio: [Float]
        let winSize: Int
        let hopSize: Int
    }

    private static func computeFrameFeatures(samples: [Float], sampleRate: Double) -> FrameFeatures {
        let winSize = max(1, Int((sampleRate * windowMs / 1000.0).rounded()))
        let hopSize = max(1, Int((sampleRate * hopMs / 1000.0).rounded()))
        guard samples.count >= winSize else {
            return FrameFeatures(env: [], zcr: [], hfRatio: [], winSize: winSize, hopSize: hopSize)
        }

        let numFrames = (samples.count - winSize) / hopSize + 1
        var rawEnv = [Float](repeating: 0, count: numFrames)
        var zcr = [Float](repeating: 0, count: numFrames)
        var hfRatio = [Float](repeating: 0, count: numFrames)
        var diffBuf = [Float](repeating: 0, count: max(1, winSize - 1))

        samples.withUnsafeBufferPointer { ptr in
            guard let base = ptr.baseAddress else { return }
            for f in 0..<numFrames {
                let start = f * hopSize
                let framePtr = base + start

                // RMS via vDSP
                var rms: Float = 0
                vDSP_rmsqv(framePtr, 1, &rms, vDSP_Length(winSize))
                rawEnv[f] = rms

                // First difference RMS via vDSP
                if winSize > 1 {
                    vDSP_vsub(framePtr, 1, framePtr + 1, 1, &diffBuf, 1, vDSP_Length(winSize - 1))
                    var diffRms: Float = 0
                    vDSP_rmsqv(diffBuf, 1, &diffRms, vDSP_Length(winSize - 1))
                    hfRatio[f] = rms > 1e-6 ? diffRms / rms : 0
                }

                // Zero crossing rate
                var crossings = 0
                var prev = framePtr[0]
                for i in 1..<winSize {
                    let s = framePtr[i]
                    if (s >= 0 && prev < 0) || (s < 0 && prev >= 0) {
                        crossings += 1
                    }
                    prev = s
                }
                zcr[f] = Float(crossings) / Float(max(1, winSize - 1))
            }
        }

        // 3-frame moving average to smooth sub-cycle modulation
        var env = [Float](repeating: 0, count: numFrames)
        for i in 0..<numFrames {
            let p = i > 0 ? rawEnv[i - 1] : rawEnv[i]
            let n = i < numFrames - 1 ? rawEnv[i + 1] : rawEnv[i]
            env[i] = (p + rawEnv[i] + n) / 3.0
        }

        return FrameFeatures(env: env, zcr: zcr, hfRatio: hfRatio, winSize: winSize, hopSize: hopSize)
    }

    private static func percentile(_ values: [Float], p: Double) -> Float {
        guard !values.isEmpty else { return 0 }
        let sorted = values.sorted()
        let idx = max(0, min(sorted.count - 1, Int(Double(sorted.count) * p)))
        return sorted[idx]
    }

    private static func meanSlice(_ arr: [Float], _ startIdx: Int, _ endIdx: Int) -> Float {
        let s = max(0, min(arr.count, startIdx))
        let e = max(s, min(arr.count, endIdx))
        guard e > s else { return 0 }
        var sum: Float = 0
        for i in s..<e { sum += arr[i] }
        return sum / Float(e - s)
    }

    private static func sliceEdgeStats(samples: [Float], startSample: Int, endSample: Int) -> (diffRatio: Float, crest: Float)? {
        let s = max(0, min(samples.count, startSample))
        let e = max(s, min(samples.count, endSample))
        guard e - s >= 2 else { return nil }

        var sumSq: Float = 0
        var diffSq: Float = 0
        var peakAbs: Float = 0
        for i in s..<e {
            let x = samples[i]
            let ax = abs(x)
            if ax > peakAbs { peakAbs = ax }
            sumSq += x * x
            if i > s {
                let d = x - samples[i - 1]
                diffSq += d * d
            }
        }
        let rms = sqrt(sumSq / Float(e - s))
        guard rms >= 1e-6 else { return nil }
        let diffRms = sqrt(diffSq / Float(e - s - 1))
        return (diffRms / rms, peakAbs / rms)
    }

    private static func extractZoom(
        samples: [Float],
        sampleRate: Double,
        normEnv: [Float],
        hopSize: Int,
        anchorIdx: Int,
        riseEndMs: Double
    ) -> (zoom: OnsetZoomData, onsetSample: Int) {
        let preSamples = Int((sampleRate * zoomPreMs / 1000.0).rounded())
        let postSamples = Int((sampleRate * zoomPostMs / 1000.0).rounded())
        let onsetSample = anchorIdx * hopSize
        let winStart = onsetSample - preSamples
        let winEnd = onsetSample + postSamples
        let totalSamples = winEnd - winStart

        var peakAbs: Float = 0
        let cs = max(0, min(samples.count, winStart))
        let ce = max(cs, min(samples.count, winEnd))
        for i in cs..<ce {
            let a = abs(samples[i])
            if a > peakAbs { peakAbs = a }
        }
        if peakAbs < 1e-6 { peakAbs = 1 }

        var waveform: [WaveformBucket] = []
        waveform.reserveCapacity(waveformBuckets)
        for b in 0..<waveformBuckets {
            let bStart = winStart + (b * totalSamples) / waveformBuckets
            let bEnd = winStart + ((b + 1) * totalSamples) / waveformBuckets
            let s = max(0, min(samples.count, bStart))
            let e = max(s, min(samples.count, bEnd))

            if e > s {
                var minVal: Float = .infinity
                var maxVal: Float = -.infinity
                for i in s..<e {
                    let v = samples[i] / peakAbs
                    if v < minVal { minVal = v }
                    if v > maxVal { maxVal = v }
                }
                waveform.append(WaveformBucket(min: minVal, max: maxVal))
            } else {
                waveform.append(WaveformBucket(min: 0, max: 0))
            }
        }

        let startFrame = Int(floor(Double(anchorIdx) - zoomPreMs / hopMs))
        let endFrame = Int(ceil(Double(anchorIdx) + zoomPostMs / hopMs))
        var envelope: [EnvelopePoint] = []
        envelope.reserveCapacity(max(0, endFrame - startFrame + 1))
        for f in startFrame...endFrame {
            let tMs = Double(f - anchorIdx) * hopMs
            let val: Float = (f >= 0 && f < normEnv.count) ? clampFloat(normEnv[f], 0, 1.35) : 0
            envelope.append(EnvelopePoint(tMs: tMs, value: val))
        }

        let zoom = OnsetZoomData(
            waveform: waveform,
            envelope: envelope,
            riseStartMs: 0,
            riseEndMs: riseEndMs,
            startMs: -zoomPreMs,
            endMs: zoomPostMs
        )
        return (zoom, onsetSample)
    }

    private static func computePhraseScore(
        env: [Float],
        zcr: [Float],
        hfRatio: [Float],
        noiseFloor: Float,
        speechStartIdx: Int
    ) -> (score: Double, weight: Double) {
        let len = env.count
        let start = max(0, min(len - 1, speechStartIdx))
        let maxEnd = min(len, start + 1300) // up to 2600ms

        var phrasePeakRms: Float = 0
        for i in start..<maxEnd {
            if env[i] > phrasePeakRms { phrasePeakRms = env[i] }
        }
        guard phrasePeakRms >= 1e-6 else { return (0, 0.25) }

        let activeThresh = max(noiseFloor * 2.5, phrasePeakRms * 0.08)
        var speechEndIdx = start
        for i in stride(from: maxEnd - 1, through: start, by: -1) {
            if env[i] >= activeThresh {
                speechEndIdx = i
                break
            }
        }
        let end = max(start + 10, min(maxEnd, speechEndIdx + 1))

        var norm = [Float](repeating: 0, count: end - start)
        for i in start..<end {
            norm[i - start] = env[i] / phrasePeakRms
        }

        // 1. Syllable attack sharpness: mean of top 3 positive 10ms slope peaks (>= 50ms apart)
        let slopeSpan = 5
        var candidates: [(idx: Int, val: Double)] = []
        if norm.count > slopeSpan {
            for i in 0..<(norm.count - slopeSpan) {
                let d = Double(norm[i + slopeSpan] - norm[i])
                if d > 0.06 {
                    candidates.append((i, d))
                }
            }
        }
        candidates.sort { $0.val > $1.val }
        var picked: [(idx: Int, val: Double)] = []
        for c in candidates {
            if picked.allSatisfy({ abs($0.idx - c.idx) >= 25 }) {
                picked.append(c)
                if picked.count >= 3 { break }
            }
        }
        let topAttackMean = picked.isEmpty ? 0 : picked.reduce(0) { $0 + $1.val } / Double(picked.count)
        let sPhraseAttack = pow(clamp((topAttackMean - 0.22) / (0.72 - 0.22), 0, 1), 1.2)

        // 2. Burst / aspiration density + 3. Dynamic modulation
        let frameActiveThresh = phrasePeakRms * 0.05
        var activeCount = 0
        var burstCount = 0
        var sumNorm: Double = 0
        var sumSqNorm: Double = 0
        var absSlopeSum: Double = 0
        var absSlopeCount = 0

        for i in start..<end {
            if env[i] >= frameActiveThresh {
                activeCount += 1
                if zcr[i] >= 0.13 || hfRatio[i] >= 0.55 {
                    burstCount += 1
                }
                let nv = Double(norm[i - start])
                sumNorm += nv
                sumSqNorm += nv * nv
                if i - start + slopeSpan < norm.count {
                    absSlopeSum += abs(Double(norm[i - start + slopeSpan]) - nv)
                    absSlopeCount += 1
                }
            }
        }

        let hfActiveRatio = activeCount > 0 ? Double(burstCount) / Double(activeCount) : 0
        let sPhraseBurst = clamp((hfActiveRatio - 0.05) / (0.34 - 0.05), 0, 1)

        let meanNorm = activeCount > 0 ? sumNorm / Double(activeCount) : 0
        let variance = activeCount > 0 ? max(0, sumSqNorm / Double(activeCount) - meanNorm * meanNorm) : 0
        let cov = meanNorm > 1e-6 ? sqrt(variance) / meanNorm : 0
        let meanAbsSlope = absSlopeCount > 0 ? absSlopeSum / Double(absSlopeCount) : 0
        let modIndex = cov + 2.0 * meanAbsSlope
        let sPhraseMod = clamp((modIndex - 0.22) / (0.68 - 0.22), 0, 1)

        let phraseScore = (0.45 * sPhraseAttack + 0.30 * sPhraseBurst + 0.25 * sPhraseMod) * 100.0
        let speechDurMs = Double(end - start) * hopMs
        let phraseWeight = (speechDurMs >= 750 || picked.count >= 2) ? 0.45 : 0.25

        return (phraseScore, phraseWeight)
    }

    static func analyze(
        samples rawSamples: [Float],
        sampleRate: Double,
        onsetType: OnsetType = .vowel,
        calibrationOffset: Int = 0
    ) -> OnsetAnalysisResult? {
        let calOffset = clamp(Double(calibrationOffset), -20, 20)
        guard !rawSamples.isEmpty, sampleRate > 0 else { return nil }

        let samples = removeDcOffset(rawSamples)
        let features = computeFrameFeatures(samples: samples, sampleRate: sampleRate)
        let env = features.env
        let zcr = features.zcr
        let hfRatio = features.hfRatio
        guard env.count >= 30 else { return nil }

        let noiseFloor = percentile(env, p: 0.2)
        var peakRms: Float = 0
        vDSP_maxv(env, 1, &peakRms, vDSP_Length(env.count))
        guard peakRms >= minPeakRms, peakRms / max(noiseFloor, 1e-6) >= minSnr else {
            return nil
        }

        // Reject ultra-short clicks/coughs and pure unvoiced broadband noise
        let activeVoiceThresh = max(noiseFloor * 2.5, peakRms * 0.12)
        var activeVoiceFrames = 0
        var voicedFrames = 0
        for i in 0..<env.count where env[i] >= activeVoiceThresh {
            activeVoiceFrames += 1
            if zcr[i] < 0.24 {
                voicedFrames += 1
            }
        }
        if Double(activeVoiceFrames) * hopMs < 160.0 || voicedFrames < 12 {
            return nil
        }

        // First sustained burst (>= 30ms)
        let burstThreshold = max(noiseFloor * 3.8, peakRms * 0.20)
        let minSustainHops = max(1, Int((sustainMs / hopMs).rounded()))
        var burstStartIdx = -1
        var consecutive = 0
        for i in 0..<env.count {
            if env[i] >= burstThreshold {
                consecutive += 1
                if consecutive >= minSustainHops {
                    burstStartIdx = i - minSustainHops + 1
                    break
                }
            } else {
                consecutive = 0
            }
        }
        guard burstStartIdx != -1 else { return nil }

        // Main initial peak within 220ms
        let searchEndIdx = min(env.count - 1, burstStartIdx + Int((initialPeakSearchMs / hopMs).rounded()))
        var initialPeakIdx = burstStartIdx
        var initialPeakRms = env[burstStartIdx]
        if burstStartIdx + 1 <= searchEndIdx {
            for i in (burstStartIdx + 1)...searchEndIdx {
                if env[i] > initialPeakRms {
                    initialPeakRms = env[i]
                    initialPeakIdx = i
                }
            }
        }
        guard initialPeakRms >= minPeakRms else { return nil }

        var normEnv = [Float](repeating: 0, count: env.count)
        var invPeak = 1.0 / initialPeakRms
        vDSP_vsmul(env, 1, &invPeak, &normEnv, 1, vDSP_Length(env.count))

        if onsetType == .plosive {
            let releaseThresh = max(noiseFloor * 2.2, initialPeakRms * 0.045)
            let maxLookbackHops = Int((maxLookbackMs / hopMs).rounded())
            let minIdx = max(0, burstStartIdx - maxLookbackHops)

            var plosiveStartIdx = burstStartIdx
            var gapHops = 0
            let maxGapHops = 6
            if burstStartIdx - 1 >= minIdx {
                for i in stride(from: burstStartIdx - 1, through: minIdx, by: -1) {
                    if env[i] >= releaseThresh {
                        plosiveStartIdx = i
                        gapHops = 0
                    } else {
                        gapHops += 1
                        if gapHops > maxGapHops { break }
                    }
                }
            }

            var vowelStartIdx = initialPeakIdx
            var voicedRun = 0
            let scanEnd = min(env.count - 1, initialPeakIdx + 20)
            if plosiveStartIdx <= scanEnd {
                for i in plosiveStartIdx...scanEnd {
                    if env[i] >= initialPeakRms * 0.40 && zcr[i] < 0.12 {
                        voicedRun += 1
                        if voicedRun >= 3 {
                            vowelStartIdx = i - 2
                            break
                        }
                    } else {
                        voicedRun = 0
                    }
                }
            }

            let aspirationMs = max(0, Double(vowelStartIdx - plosiveStartIdx) * hopMs)
            let burstEndIdx = max(plosiveStartIdx + 5, vowelStartIdx)
            let burstEnergyRatio = Double(meanSlice(normEnv, plosiveStartIdx, burstEndIdx))
            let hfBurst = Double(meanSlice(hfRatio, plosiveStartIdx, max(plosiveStartIdx + 10, vowelStartIdx)))
            let hfSteady = Double(meanSlice(hfRatio, vowelStartIdx + 15, vowelStartIdx + 55))
            let hfBurstDelta = max(0, hfBurst - hfSteady)

            var t85Idx = max(vowelStartIdx, initialPeakIdx)
            if vowelStartIdx <= initialPeakIdx {
                for i in vowelStartIdx...initialPeakIdx {
                    if env[i] >= initialPeakRms * 0.85 {
                        t85Idx = i
                        break
                    }
                }
            }
            let riseTimeMs = max(0, Double(t85Idx - vowelStartIdx) * hopMs)

            let slopeSpanHops = 5
            let slopeStart = max(0, min(max(0, normEnv.count - slopeSpanHops - 1), plosiveStartIdx - 2))
            let slopeEnd = max(slopeStart, min(max(0, normEnv.count - slopeSpanHops - 1), initialPeakIdx))
            var maxAttackSlope: Double = 0
            if slopeStart <= slopeEnd && normEnv.count > slopeSpanHops {
                for i in slopeStart...slopeEnd {
                    let s = Double(normEnv[i + slopeSpanHops] - normEnv[i])
                    if s > maxAttackSlope { maxAttackSlope = s }
                }
            }

            let sAsp = pow(clamp((aspirationMs - 22) / (88 - 22), 0, 1), 1.15)
            let sBurst = pow(clamp((burstEnergyRatio - 0.09) / (0.36 - 0.09), 0, 1), 1.05)
            let sSlope = pow(clamp((maxAttackSlope - 0.24) / (0.80 - 0.24), 0, 1), 1.2)
            let sHf = clamp((hfBurstDelta - 0.14) / (0.72 - 0.14), 0, 1)

            let onsetRawScore = (0.45 * sAsp + 0.25 * sBurst + 0.15 * sSlope + 0.15 * sHf) * 100.0
            let phrase = computePhraseScore(env: env, zcr: zcr, hfRatio: hfRatio, noiseFloor: noiseFloor, speechStartIdx: plosiveStartIdx)
            let rawScore = (1.0 - phrase.weight) * onsetRawScore + phrase.weight * phrase.score
            let tightnessScore = Int(clamp(rawScore + calOffset, 0, 100).rounded())

            let (zoom, onsetSample) = extractZoom(
                samples: samples,
                sampleRate: sampleRate,
                normEnv: normEnv,
                hopSize: features.hopSize,
                anchorIdx: plosiveStartIdx,
                riseEndMs: max(riseTimeMs, aspirationMs)
            )

            return OnsetAnalysisResult(
                onsetType: .plosive,
                tightnessScore: tightnessScore,
                rawScore: rawScore,
                metrics: OnsetMetrics(
                    riseTimeMs: (riseTimeMs * 10).rounded() / 10,
                    maxAttackSlope: (maxAttackSlope * 1000).rounded() / 1000,
                    earlyEnergyRatio: (burstEnergyRatio * 1000).rounded() / 1000,
                    onsetEdgeRatio: (hfBurstDelta * 1000).rounded() / 1000,
                    aspirationMs: (aspirationMs * 10).rounded() / 10,
                    onsetScore: Int(onsetRawScore.rounded()),
                    phraseScore: Int(phrase.score.rounded())
                ),
                zoom: zoom,
                onsetSample: onsetSample,
                sampleRate: sampleRate
            )
        }

        // Vowel glottal onset analysis
        let onsetThreshold = max(noiseFloor * 1.8, initialPeakRms * 0.06)
        let maxLookbackHops = Int((maxLookbackMs / hopMs).rounded())
        let minLookbackIdx = max(0, burstStartIdx - maxLookbackHops)
        var t10Idx = burstStartIdx
        while t10Idx > minLookbackIdx && env[t10Idx] >= onsetThreshold {
            t10Idx -= 1
        }
        if t10Idx < burstStartIdx && env[t10Idx] < onsetThreshold {
            t10Idx += 1
        }

        let t85Threshold = initialPeakRms * 0.85
        var t85Idx = initialPeakIdx
        if t10Idx <= initialPeakIdx {
            for i in t10Idx...initialPeakIdx {
                if env[i] >= t85Threshold {
                    t85Idx = i
                    break
                }
            }
        }

        let riseTimeMs = max(0, Double(t85Idx - t10Idx) * hopMs)
        let sRise = pow(clamp((58 - riseTimeMs) / (58 - 10), 0, 1), 1.35)

        let slopeSpanHops = 5
        let slopeStart = max(0, min(max(0, normEnv.count - slopeSpanHops - 1), t10Idx - 3))
        let slopeEnd = max(slopeStart, min(max(0, normEnv.count - slopeSpanHops - 1), t85Idx + 5))
        var maxAttackSlope: Double = 0
        if slopeStart <= slopeEnd && normEnv.count > slopeSpanHops {
            for i in slopeStart...slopeEnd {
                let s = Double(normEnv[i + slopeSpanHops] - normEnv[i])
                if s > maxAttackSlope { maxAttackSlope = s }
            }
        }
        let sSlope = pow(clamp((maxAttackSlope - 0.26) / (0.82 - 0.26), 0, 1), 1.3)

        let earlyEnergyRatio = Double(meanSlice(normEnv, t10Idx, t10Idx + 10))
        let sEarly = pow(clamp((earlyEnergyRatio - 0.30) / (0.82 - 0.30), 0, 1), 1.25)

        let onsetSampleRaw = t10Idx * features.hopSize
        let onsetStats = sliceEdgeStats(
            samples: samples,
            startSample: onsetSampleRaw,
            endSample: onsetSampleRaw + Int((sampleRate * 0.04).rounded())
        )
        let steadyStats = sliceEdgeStats(
            samples: samples,
            startSample: onsetSampleRaw + Int((sampleRate * 0.06).rounded()),
            endSample: onsetSampleRaw + Int((sampleRate * 0.14).rounded())
        )
        let diffDelta = Double((onsetStats?.diffRatio ?? 0) - (steadyStats?.diffRatio ?? 0))
        let crestDelta = Double((onsetStats?.crest ?? 0) - (steadyStats?.crest ?? 0))
        let onsetEdgeRatio = diffDelta + max(0, crestDelta) * 0.15
        let sEdge = clamp((onsetEdgeRatio - 0.12) / (0.50 - 0.12), 0, 1)

        let onsetRawScore = (0.40 * sRise + 0.30 * sSlope + 0.20 * sEarly + 0.10 * sEdge) * 100.0
        let phrase = computePhraseScore(env: env, zcr: zcr, hfRatio: hfRatio, noiseFloor: noiseFloor, speechStartIdx: t10Idx)
        let rawScore = (1.0 - phrase.weight) * onsetRawScore + phrase.weight * phrase.score
        let tightnessScore = Int(clamp(rawScore + calOffset, 0, 100).rounded())

        let (zoom, onsetSample) = extractZoom(
            samples: samples,
            sampleRate: sampleRate,
            normEnv: normEnv,
            hopSize: features.hopSize,
            anchorIdx: t10Idx,
            riseEndMs: riseTimeMs
        )

        return OnsetAnalysisResult(
            onsetType: .vowel,
            tightnessScore: tightnessScore,
            rawScore: rawScore,
            metrics: OnsetMetrics(
                riseTimeMs: (riseTimeMs * 10).rounded() / 10,
                maxAttackSlope: (maxAttackSlope * 1000).rounded() / 1000,
                earlyEnergyRatio: (earlyEnergyRatio * 1000).rounded() / 1000,
                onsetEdgeRatio: (onsetEdgeRatio * 1000).rounded() / 1000,
                aspirationMs: 0,
                onsetScore: Int(onsetRawScore.rounded()),
                phraseScore: Int(phrase.score.rounded())
            ),
            zoom: zoom,
            onsetSample: onsetSample,
            sampleRate: sampleRate
        )
    }

    // MARK: - Deterministic Synthetic Waveforms (for Demo & Automated Tests)

    private struct Mulberry32 {
        var state: UInt32
        mutating func next() -> Double {
            state &+= 0x6D2B79F5
            var t = state
            t = (t ^ (t >> 15)) &* (1 | t)
            t ^= t &+ ((t ^ (t >> 7)) &* (61 | t))
            return Double(t ^ (t >> 14)) / 4294967296.0
        }
    }

    static func generateSyntheticWave(type: SyntheticWaveType, sampleRate: Double = 44100) -> [Float] {
        let isPhrase = (type == .jpPhrase || type == .zhPhrase)
        let durationSec = isPhrase ? 1.45 : 1.0
        let totalSamples = Int((sampleRate * durationSec).rounded())
        var samples = [Float](repeating: 0, count: totalSamples)

        let seed: UInt32
        switch type {
        case .soft: seed = 20261221
        case .tight: seed = 20261222
        case .naturalSoft: seed = 20261223
        case .jpPlosive: seed = 20261224
        case .zhPlosive: seed = 20261225
        case .jpPhrase: seed = 20261226
        case .zhPhrase: seed = 20261227
        }
        var rng = Mulberry32(state: seed)

        let f0 = 165.0
        let onsetSec = 0.25
        let endSec = isPhrase ? 1.32 : 0.85
        let noiseLevel = 0.0025
        let twoPi = Double.pi * 2.0
        var prevNoise = 0.0

        if isPhrase {
            let isZh = (type == .zhPhrase)
            let sylStarts = [0.25, 0.52, 0.79, 1.05]
            let sylLen = isZh ? 0.23 : 0.265
            let aspDur = isZh ? 0.085 : 0.022
            let aspAmp = isZh ? 0.20 : 0.048
            let vowelAttack = isZh ? 0.012 : 0.048
            let relDur = isZh ? 0.035 : 0.055

            for i in 0..<totalSamples {
                let t = Double(i) / sampleRate
                let bgNoise = (rng.next() * 2.0 - 1.0) * noiseLevel
                var sig = 0.0

                for (s, sStart) in sylStarts.enumerated() {
                    let sEnd = sStart + sylLen
                    if t < sStart || t > sEnd { continue }
                    let dt = t - sStart
                    let rem = sEnd - t
                    let rel = rem < relDur ? sin((rem / relDur) * (Double.pi / 2.0)) : 1.0

                    if dt < aspDur {
                        let white = rng.next() * 2.0 - 1.0
                        let hpNoise = (white - prevNoise) * 0.7
                        prevNoise = white
                        let bEnv = dt < 0.006 ? 1.0 : exp(-(dt - 0.006) / (isZh ? 0.052 : 0.014))
                        sig += hpNoise * bEnv * aspAmp * rel
                    }

                    if dt >= aspDur - 0.004 {
                        let vdt = max(0.0, dt - (aspDur - 0.004))
                        let vEnv = vdt < vowelAttack ? 0.5 * (1.0 - cos(Double.pi * (vdt / vowelAttack))) * 0.45 : 0.45
                        let pitch = f0 * (isZh ? (s % 2 == 0 ? 1.18 : 0.92) : 1.0)
                        let base = 0.55 * sin(twoPi * pitch * vdt)
                            + 0.28 * sin(twoPi * pitch * 2.0 * vdt)
                            + 0.14 * sin(twoPi * pitch * 3.0 * vdt)
                            + 0.06 * sin(twoPi * pitch * 4.0 * vdt)
                        sig += vEnv * rel * base
                    }
                }
                samples[i] = Float(bgNoise + sig)
            }
            return samples
        }

        for i in 0..<totalSamples {
            let t = Double(i) / sampleRate
            let bgNoise = (rng.next() * 2.0 - 1.0) * noiseLevel
            if t < onsetSec || t > endSec {
                samples[i] = Float(bgNoise)
                continue
            }

            let dt = t - onsetSec
            let rem = endSec - t
            let releaseEnv = rem < 0.08 ? sin((rem / 0.08) * (Double.pi / 2.0)) : 1.0

            if type == .jpPlosive || type == .zhPlosive {
                let isZh = (type == .zhPlosive)
                let aspDur = isZh ? 0.092 : 0.026
                let aspAmp = isZh ? 0.19 : 0.055
                let vowelAttack = isZh ? 0.014 : 0.036

                var sig = 0.0
                if dt < aspDur {
                    let white = rng.next() * 2.0 - 1.0
                    let hpNoise = (white - prevNoise) * 0.7
                    prevNoise = white
                    let burstEnv = dt < 0.006 ? 1.0 : exp(-(dt - 0.006) / (isZh ? 0.055 : 0.016))
                    sig += hpNoise * burstEnv * aspAmp
                }
                if dt >= aspDur - 0.004 {
                    let vdt = max(0.0, dt - (aspDur - 0.004))
                    let vEnv = vdt < vowelAttack ? 0.5 * (1.0 - cos(Double.pi * (vdt / vowelAttack))) * 0.45 : 0.45
                    let base = 0.55 * sin(twoPi * f0 * vdt)
                        + 0.28 * sin(twoPi * f0 * 2.0 * vdt)
                        + 0.14 * sin(twoPi * f0 * 3.0 * vdt)
                        + 0.06 * sin(twoPi * f0 * 4.0 * vdt)
                    sig += vEnv * base
                }
                samples[i] = Float(bgNoise + releaseEnv * sig)
                continue
            }

            let base = 0.55 * sin(twoPi * f0 * dt)
                + 0.28 * sin(twoPi * f0 * 2.0 * dt)
                + 0.14 * sin(twoPi * f0 * 3.0 * dt)
                + 0.06 * sin(twoPi * f0 * 4.0 * dt)

            var env = 0.0
            var burst = 0.0

            switch type {
            case .tight:
                let attack = 1.0 - exp(-dt / 0.0045)
                let transient = 0.28 * exp(-dt / 0.028)
                env = (attack + transient) * 0.42
                if dt < 0.03 {
                    let bEnv = exp(-dt / 0.011)
                    let hfTone = sin(twoPi * 2400.0 * dt) * 0.35
                    let hfNoise = (rng.next() * 2.0 - 1.0) * 0.75
                    burst = bEnv * (hfNoise + hfTone) * 0.22
                }
            case .naturalSoft:
                let attackDur = 0.056
                env = dt < attackDur ? 0.5 * (1.0 - cos(Double.pi * (dt / attackDur))) * 0.45 : 0.45
            default:
                let attackDur = 0.09
                env = dt < attackDur ? 0.5 * (1.0 - cos(Double.pi * (dt / attackDur))) * 0.45 : 0.45
            }

            samples[i] = Float(bgNoise + releaseEnv * (env * base + burst))
        }

        return samples
    }
}
