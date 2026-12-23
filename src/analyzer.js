/**
 * OnsetLab - Dual-mode vocal onset & aspiration (VOT) analyzer
 *
 * Supports two onset analysis modes:
 *  - 'vowel':   Measures glottal closure tightness on vowel-initial phrases
 *  - 'plosive': Measures plosive burst energy, high-frequency aspiration ratio,
 *               and Voice Onset Time (VOT) on k / t / p / ch initial phrases
 *
 * Pure ES module with zero external dependencies for easy porting to Swift/AVAudioEngine.
 */

const DEFAULTS = {
  windowMs: 10,
  hopMs: 2,
  minPeakRms: 0.012,
  minSnr: 3.5,
  sustainMs: 30,
  initialPeakSearchMs: 220,
  maxLookbackMs: 200,
  zoomPreMs: 30,
  zoomPostMs: 180,
  waveformBuckets: 210,
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function removeDcOffset(samples) {
  const len = samples.length;
  const out = new Float32Array(len);
  if (len === 0) return out;

  let sum = 0;
  for (let i = 0; i < len; i++) {
    sum += samples[i];
  }
  const mean = sum / len;
  for (let i = 0; i < len; i++) {
    out[i] = samples[i] - mean;
  }
  return out;
}

function computeFrameFeatures(samples, sampleRate, windowMs, hopMs) {
  const winSize = Math.max(1, Math.round((sampleRate * windowMs) / 1000));
  const hopSize = Math.max(1, Math.round((sampleRate * hopMs) / 1000));
  if (samples.length < winSize) {
    return {
      env: new Float32Array(0),
      zcr: new Float32Array(0),
      hfRatio: new Float32Array(0),
      winSize,
      hopSize,
    };
  }

  const numFrames = Math.floor((samples.length - winSize) / hopSize) + 1;
  const rawEnv = new Float32Array(numFrames);
  const zcr = new Float32Array(numFrames);
  const hfRatio = new Float32Array(numFrames);

  for (let f = 0; f < numFrames; f++) {
    const start = f * hopSize;
    let sumSq = 0;
    let diffSq = 0;
    let crossings = 0;
    let prev = samples[start];

    for (let i = 0; i < winSize; i++) {
      const s = samples[start + i];
      sumSq += s * s;
      if (i > 0) {
        const d = s - prev;
        diffSq += d * d;
        if ((s >= 0 && prev < 0) || (s < 0 && prev >= 0)) {
          crossings++;
        }
      }
      prev = s;
    }

    const rms = Math.sqrt(sumSq / winSize);
    rawEnv[f] = rms;
    zcr[f] = crossings / Math.max(1, winSize - 1);
    hfRatio[f] = rms > 1e-6 ? Math.sqrt(diffSq / Math.max(1, winSize - 1)) / rms : 0;
  }

  // Light 3-frame moving average to smooth sub-cycle modulation while preserving sharp attacks
  const env = new Float32Array(numFrames);
  for (let i = 0; i < numFrames; i++) {
    const p = i > 0 ? rawEnv[i - 1] : rawEnv[i];
    const n = i < numFrames - 1 ? rawEnv[i + 1] : rawEnv[i];
    env[i] = (p + rawEnv[i] + n) / 3;
  }

  return { env, zcr, hfRatio, winSize, hopSize };
}

function percentile(values, p) {
  if (values.length === 0) return 0;
  const sorted = Float32Array.from(values).sort();
  const idx = clamp(Math.floor(sorted.length * p), 0, sorted.length - 1);
  return sorted[idx];
}

function meanSlice(arr, startIdx, endIdx) {
  const s = clamp(startIdx, 0, arr.length);
  const e = clamp(endIdx, s, arr.length);
  if (e <= s) return 0;
  let sum = 0;
  for (let i = s; i < e; i++) {
    sum += arr[i];
  }
  return sum / (e - s);
}

function computeSliceDiffRatio(samples, startSample, endSample) {
  const s = clamp(Math.floor(startSample), 0, samples.length);
  const e = clamp(Math.floor(endSample), s, samples.length);
  if (e - s < 2) return 0;

  let sumSq = 0;
  let diffSq = 0;
  let peakAbs = 0;

  for (let i = s; i < e; i++) {
    const x = samples[i];
    const absX = Math.abs(x);
    if (absX > peakAbs) peakAbs = absX;
    sumSq += x * x;
    if (i > s) {
      const d = x - samples[i - 1];
      diffSq += d * d;
    }
  }

  const rms = Math.sqrt(sumSq / (e - s));
  if (rms < 1e-6) return 0;
  const diffRms = Math.sqrt(diffSq / (e - s - 1));
  return {
    diffRatio: diffRms / rms,
    crestFactor: peakAbs / rms,
  };
}

function extractZoomData(samples, sampleRate, normEnv, hopSize, hopMs, anchorIdx, riseEndMs) {
  const preSamples = Math.round((sampleRate * DEFAULTS.zoomPreMs) / 1000);
  const postSamples = Math.round((sampleRate * DEFAULTS.zoomPostMs) / 1000);
  const onsetSample = anchorIdx * hopSize;
  const winStart = onsetSample - preSamples;
  const winEnd = onsetSample + postSamples;
  const totalSamples = winEnd - winStart;

  let peakAbs = 0;
  const clampStart = clamp(winStart, 0, samples.length);
  const clampEnd = clamp(winEnd, 0, samples.length);
  for (let i = clampStart; i < clampEnd; i++) {
    const a = Math.abs(samples[i]);
    if (a > peakAbs) peakAbs = a;
  }
  if (peakAbs < 1e-6) peakAbs = 1;

  const buckets = DEFAULTS.waveformBuckets;
  const waveform = [];
  for (let b = 0; b < buckets; b++) {
    const bStart = winStart + Math.floor((b * totalSamples) / buckets);
    const bEnd = winStart + Math.floor(((b + 1) * totalSamples) / buckets);
    const s = clamp(bStart, 0, samples.length);
    const e = clamp(bEnd, 0, samples.length);

    let minVal = 0;
    let maxVal = 0;
    if (e > s) {
      minVal = Infinity;
      maxVal = -Infinity;
      for (let i = s; i < e; i++) {
        const v = samples[i] / peakAbs;
        if (v < minVal) minVal = v;
        if (v > maxVal) maxVal = v;
      }
    }
    waveform.push({
      min: Number.isFinite(minVal) ? minVal : 0,
      max: Number.isFinite(maxVal) ? maxVal : 0,
    });
  }

  const startFrame = Math.floor(anchorIdx - DEFAULTS.zoomPreMs / hopMs);
  const endFrame = Math.ceil(anchorIdx + DEFAULTS.zoomPostMs / hopMs);
  const envelope = [];
  for (let f = startFrame; f <= endFrame; f++) {
    const tMs = (f - anchorIdx) * hopMs;
    const value = f >= 0 && f < normEnv.length ? clamp(normEnv[f], 0, 1.35) : 0;
    envelope.push({ tMs, value });
  }

  return {
    waveform,
    envelope,
    riseStartMs: 0,
    riseEndMs,
    startMs: -DEFAULTS.zoomPreMs,
    endMs: DEFAULTS.zoomPostMs,
    onsetSample,
  };
}

function computePhraseScore(env, zcr, hfRatio, noiseFloor, speechStartIdx) {
  const len = env.length;
  const start = clamp(speechStartIdx, 0, Math.max(0, len - 1));
  const maxEnd = Math.min(len, start + 1300); // up to 2600ms

  let phrasePeakRms = 0;
  for (let i = start; i < maxEnd; i++) {
    if (env[i] > phrasePeakRms) phrasePeakRms = env[i];
  }
  if (phrasePeakRms < 1e-6) {
    return {
      phraseScore: 0,
      phraseAttackSharpness: 0,
      phraseBurstDensity: 0,
      phraseModulation: 0,
    };
  }

  const activeThresh = Math.max(noiseFloor * 2.5, phrasePeakRms * 0.08);
  let speechEndIdx = start;
  for (let i = maxEnd - 1; i >= start; i--) {
    if (env[i] >= activeThresh) {
      speechEndIdx = i;
      break;
    }
  }
  const end = Math.max(start + 10, Math.min(maxEnd, speechEndIdx + 1));

  // Normalize envelope by phrase peak (volume-invariant)
  const norm = new Float32Array(end - start);
  for (let i = start; i < end; i++) {
    norm[i - start] = env[i] / phrasePeakRms;
  }

  // 1. Syllable attack sharpness: mean of top 3 positive 10ms slope peaks (>= 50ms apart)
  const slopeSpan = 5; // 10ms
  const candidates = [];
  for (let i = 0; i < norm.length - slopeSpan; i++) {
    const d = norm[i + slopeSpan] - norm[i];
    if (d > 0.06) {
      candidates.push({ idx: i, val: d });
    }
  }
  candidates.sort((a, b) => b.val - a.val);
  const picked = [];
  for (const c of candidates) {
    if (picked.every((p) => Math.abs(p.idx - c.idx) >= 25)) {
      picked.push(c);
      if (picked.length >= 3) break;
    }
  }
  const topAttackMean =
    picked.length > 0 ? picked.reduce((a, b) => a + b.val, 0) / picked.length : 0;
  const sPhraseAttack = Math.pow(clamp((topAttackMean - 0.22) / (0.72 - 0.22), 0, 1), 1.2);

  // 2. Burst / aspiration density across active frames
  const frameActiveThresh = phrasePeakRms * 0.05;
  let activeCount = 0;
  let burstCount = 0;
  let sumNorm = 0;
  let sumSqNorm = 0;
  let absSlopeSum = 0;
  let absSlopeCount = 0;

  for (let i = start; i < end; i++) {
    if (env[i] >= frameActiveThresh) {
      activeCount++;
      if (zcr[i] >= 0.13 || hfRatio[i] >= 0.55) {
        burstCount++;
      }
      const nv = norm[i - start];
      sumNorm += nv;
      sumSqNorm += nv * nv;
      if (i - start + slopeSpan < norm.length) {
        absSlopeSum += Math.abs(norm[i - start + slopeSpan] - nv);
        absSlopeCount++;
      }
    }
  }

  const hfActiveRatio = activeCount > 0 ? burstCount / activeCount : 0;
  const sPhraseBurst = clamp((hfActiveRatio - 0.05) / (0.34 - 0.05), 0, 1);

  // 3. Amplitude modulation / dynamic contour across active frames
  const meanNorm = activeCount > 0 ? sumNorm / activeCount : 0;
  const variance = activeCount > 0 ? Math.max(0, sumSqNorm / activeCount - meanNorm * meanNorm) : 0;
  const cov = meanNorm > 1e-6 ? Math.sqrt(variance) / meanNorm : 0;
  const meanAbsSlope = absSlopeCount > 0 ? absSlopeSum / absSlopeCount : 0;
  const modIndex = cov + 2.0 * meanAbsSlope;
  const sPhraseMod = clamp((modIndex - 0.22) / (0.68 - 0.22), 0, 1);

  const phraseScore = (0.45 * sPhraseAttack + 0.30 * sPhraseBurst + 0.25 * sPhraseMod) * 100;
  const speechDurMs = (end - start) * DEFAULTS.hopMs;
  const phraseWeight = speechDurMs >= 750 || picked.length >= 2 ? 0.45 : 0.25;

  return {
    phraseScore,
    phraseWeight,
    phraseAttackSharpness: topAttackMean,
    phraseBurstDensity: hfActiveRatio,
    phraseModulation: modIndex,
  };
}

/**
 * Analyze vocal onset & whole-phrase delivery from raw mono PCM samples.
 * Combines initial onset analysis (55%) with whole-phrase acoustic delivery (45%).
 *
 * @param {Float32Array | number[]} rawSamples
 * @param {number} sampleRate
 * @param {{ calibrationOffset?: number, onsetType?: 'vowel' | 'plosive' }} [options]
 */
export function analyzeOnset(rawSamples, sampleRate, options = {}) {
  const calibrationOffset = clamp(Number(options.calibrationOffset) || 0, -20, 20);
  const onsetType = options.onsetType === 'plosive' ? 'plosive' : 'vowel';

  if (!rawSamples || rawSamples.length === 0 || !sampleRate || sampleRate <= 0) {
    return { ok: false, reason: 'too_quiet' };
  }

  const samples = removeDcOffset(rawSamples);
  const { env, zcr, hfRatio, hopSize } = computeFrameFeatures(
    samples,
    sampleRate,
    DEFAULTS.windowMs,
    DEFAULTS.hopMs
  );
  if (env.length < 30) {
    return { ok: false, reason: 'too_quiet' };
  }

  const noiseFloor = percentile(env, 0.2);
  let peakRms = 0;
  for (let i = 0; i < env.length; i++) {
    if (env[i] > peakRms) peakRms = env[i];
  }

  if (peakRms < DEFAULTS.minPeakRms || peakRms / Math.max(noiseFloor, 1e-6) < DEFAULTS.minSnr) {
    return { ok: false, reason: 'too_quiet' };
  }

  // Reject ultra-short clicks/coughs and pure unvoiced broadband noise
  const activeVoiceThresh = Math.max(noiseFloor * 2.5, peakRms * 0.12);
  let activeVoiceFrames = 0;
  let voicedFrames = 0;
  for (let i = 0; i < env.length; i++) {
    if (env[i] >= activeVoiceThresh) {
      activeVoiceFrames++;
      if (zcr[i] < 0.24) voicedFrames++;
    }
  }
  if (activeVoiceFrames * DEFAULTS.hopMs < 160 || voicedFrames < 12) {
    return { ok: false, reason: 'too_quiet' };
  }

  // First sustained voiced/energetic region (>= 30ms)
  const burstThreshold = Math.max(noiseFloor * 3.8, peakRms * 0.20);
  const minSustainHops = Math.max(1, Math.round(DEFAULTS.sustainMs / DEFAULTS.hopMs));

  let burstStartIdx = -1;
  let consecutive = 0;
  for (let i = 0; i < env.length; i++) {
    if (env[i] >= burstThreshold) {
      consecutive++;
      if (consecutive >= minSustainHops) {
        burstStartIdx = i - minSustainHops + 1;
        break;
      }
    } else {
      consecutive = 0;
    }
  }

  if (burstStartIdx === -1) {
    return { ok: false, reason: 'too_quiet' };
  }

  // Main initial peak within 220ms of sustained burst
  const searchEndIdx = Math.min(
    env.length - 1,
    burstStartIdx + Math.round(DEFAULTS.initialPeakSearchMs / DEFAULTS.hopMs)
  );
  let initialPeakIdx = burstStartIdx;
  let initialPeakRms = env[burstStartIdx];
  for (let i = burstStartIdx + 1; i <= searchEndIdx; i++) {
    if (env[i] > initialPeakRms) {
      initialPeakRms = env[i];
      initialPeakIdx = i;
    }
  }

  if (initialPeakRms < DEFAULTS.minPeakRms) {
    return { ok: false, reason: 'too_quiet' };
  }

  const normEnv = new Float32Array(env.length);
  for (let i = 0; i < env.length; i++) {
    normEnv[i] = env[i] / initialPeakRms;
  }

  const hopMs = DEFAULTS.hopMs;

  if (onsetType === 'plosive') {
    // 1. Walk backward from burstStartIdx to locate earliest plosive release onset
    //    (allows brief <=12ms stop-gap dips between release spike and aspiration)
    const releaseThresh = Math.max(noiseFloor * 2.2, initialPeakRms * 0.045);
    const maxLookbackHops = Math.round(DEFAULTS.maxLookbackMs / hopMs);
    const minIdx = Math.max(0, burstStartIdx - maxLookbackHops);

    let plosiveStartIdx = burstStartIdx;
    let gapHops = 0;
    const maxGapHops = 6; // 12ms
    for (let i = burstStartIdx - 1; i >= minIdx; i--) {
      if (env[i] >= releaseThresh) {
        plosiveStartIdx = i;
        gapHops = 0;
      } else {
        gapHops++;
        if (gapHops > maxGapHops) break;
      }
    }

    // 2. Scan forward from plosiveStartIdx to find voiced vowel onset (low ZCR + strong energy)
    let vowelStartIdx = initialPeakIdx;
    let voicedRun = 0;
    for (let i = plosiveStartIdx; i <= Math.min(env.length - 1, initialPeakIdx + 20); i++) {
      if (env[i] >= initialPeakRms * 0.40 && zcr[i] < 0.12) {
        voicedRun++;
        if (voicedRun >= 3) {
          vowelStartIdx = i - 2;
          break;
        }
      } else {
        voicedRun = 0;
      }
    }

    const aspirationMs = Math.max(0, (vowelStartIdx - plosiveStartIdx) * hopMs);
    const burstEndIdx = Math.max(plosiveStartIdx + 5, vowelStartIdx);
    const burstEnergyRatio = meanSlice(normEnv, plosiveStartIdx, burstEndIdx);

    const hfBurst = meanSlice(hfRatio, plosiveStartIdx, Math.max(plosiveStartIdx + 10, vowelStartIdx));
    const hfSteady = meanSlice(hfRatio, vowelStartIdx + 15, vowelStartIdx + 55);
    const hfBurstDelta = Math.max(0, hfBurst - hfSteady);

    // Rise time from vowel start to 85% peak
    let t85Idx = Math.max(vowelStartIdx, initialPeakIdx);
    for (let i = vowelStartIdx; i <= initialPeakIdx; i++) {
      if (env[i] >= initialPeakRms * 0.85) {
        t85Idx = i;
        break;
      }
    }
    const riseTimeMs = Math.max(0, (t85Idx - vowelStartIdx) * hopMs);

    // Max attack slope over 10ms across vowel onset / initial burst
    const slopeSpanHops = 5;
    const slopeStart = clamp(plosiveStartIdx - 2, 0, Math.max(0, normEnv.length - slopeSpanHops - 1));
    const slopeEnd = clamp(initialPeakIdx, slopeStart, Math.max(0, normEnv.length - slopeSpanHops - 1));
    let maxAttackSlope = 0;
    for (let i = slopeStart; i <= slopeEnd; i++) {
      const slope = normEnv[i + slopeSpanHops] - normEnv[i];
      if (slope > maxAttackSlope) maxAttackSlope = slope;
    }

    // Score sub-components (volume-invariant & silence-offset-invariant)
    const sAsp = Math.pow(clamp((aspirationMs - 22) / (88 - 22), 0, 1), 1.15);
    const sBurst = Math.pow(clamp((burstEnergyRatio - 0.09) / (0.36 - 0.09), 0, 1), 1.05);
    const sSlope = Math.pow(clamp((maxAttackSlope - 0.24) / (0.80 - 0.24), 0, 1), 1.2);
    const sHf = clamp((hfBurstDelta - 0.14) / (0.72 - 0.14), 0, 1);

    const onsetRawScore = (0.45 * sAsp + 0.25 * sBurst + 0.15 * sSlope + 0.15 * sHf) * 100;
    const phrase = computePhraseScore(env, zcr, hfRatio, noiseFloor, plosiveStartIdx);
    const rawScore = (1 - phrase.phraseWeight) * onsetRawScore + phrase.phraseWeight * phrase.phraseScore;
    const tightnessScore = Math.round(clamp(rawScore + calibrationOffset, 0, 100));

    const zoom = extractZoomData(
      samples,
      sampleRate,
      normEnv,
      hopSize,
      hopMs,
      plosiveStartIdx,
      Math.max(riseTimeMs, aspirationMs)
    );

    return {
      ok: true,
      onsetType: 'plosive',
      tightnessScore,
      rawScore,
      metrics: {
        riseTimeMs: Math.round(riseTimeMs * 10) / 10,
        maxAttackSlope: Math.round(maxAttackSlope * 1000) / 1000,
        earlyEnergyRatio: Math.round(burstEnergyRatio * 1000) / 1000,
        onsetEdgeRatio: Math.round(hfBurstDelta * 1000) / 1000,
        aspirationMs: Math.round(aspirationMs * 10) / 10,
        onsetScore: Math.round(onsetRawScore),
        phraseScore: Math.round(phrase.phraseScore),
      },
      subScores: {
        sAsp: Math.round(sAsp * 100),
        sBurst: Math.round(sBurst * 100),
        sSlope: Math.round(sSlope * 100),
        sHf: Math.round(sHf * 100),
      },
      zoom: {
        waveform: zoom.waveform,
        envelope: zoom.envelope,
        riseStartMs: zoom.riseStartMs,
        riseEndMs: zoom.riseEndMs,
        startMs: zoom.startMs,
        endMs: zoom.endMs,
      },
      onsetSample: zoom.onsetSample,
      sampleRate,
    };
  }

  // Vowel glottal onset analysis path
  const onsetThreshold = Math.max(noiseFloor * 1.8, initialPeakRms * 0.06);
  const maxLookbackHops = Math.round(DEFAULTS.maxLookbackMs / hopMs);
  const minLookbackIdx = Math.max(0, burstStartIdx - maxLookbackHops);
  let t10Idx = burstStartIdx;
  while (t10Idx > minLookbackIdx && env[t10Idx] >= onsetThreshold) {
    t10Idx--;
  }
  if (t10Idx < burstStartIdx && env[t10Idx] < onsetThreshold) {
    t10Idx++;
  }

  const t85Threshold = initialPeakRms * 0.85;
  let t85Idx = initialPeakIdx;
  for (let i = t10Idx; i <= initialPeakIdx; i++) {
    if (env[i] >= t85Threshold) {
      t85Idx = i;
      break;
    }
  }

  const riseTimeMs = Math.max(0, (t85Idx - t10Idx) * hopMs);
  const sRise = Math.pow(clamp((58 - riseTimeMs) / (58 - 10), 0, 1), 1.35);

  const slopeSpanHops = 5;
  const slopeStart = clamp(t10Idx - 3, 0, Math.max(0, normEnv.length - slopeSpanHops - 1));
  const slopeEnd = clamp(t85Idx + 5, slopeStart, Math.max(0, normEnv.length - slopeSpanHops - 1));
  let maxAttackSlope = 0;
  for (let i = slopeStart; i <= slopeEnd; i++) {
    const slope = normEnv[i + slopeSpanHops] - normEnv[i];
    if (slope > maxAttackSlope) maxAttackSlope = slope;
  }
  const sSlope = Math.pow(clamp((maxAttackSlope - 0.26) / (0.82 - 0.26), 0, 1), 1.3);

  const earlyEnergyRatio = meanSlice(normEnv, t10Idx, t10Idx + 10);
  const sEarly = Math.pow(clamp((earlyEnergyRatio - 0.30) / (0.82 - 0.30), 0, 1), 1.25);

  const onsetSample = t10Idx * hopSize;
  const onsetSlice = computeSliceDiffRatio(
    samples,
    onsetSample,
    onsetSample + Math.round(sampleRate * 0.04)
  );
  const steadySlice = computeSliceDiffRatio(
    samples,
    onsetSample + Math.round(sampleRate * 0.06),
    onsetSample + Math.round(sampleRate * 0.14)
  );
  const diffDelta =
    typeof onsetSlice === 'object' && typeof steadySlice === 'object'
      ? onsetSlice.diffRatio - steadySlice.diffRatio
      : 0;
  const crestDelta =
    typeof onsetSlice === 'object' && typeof steadySlice === 'object'
      ? onsetSlice.crestFactor - steadySlice.crestFactor
      : 0;
  const onsetEdgeRatio = diffDelta + Math.max(0, crestDelta) * 0.15;
  const sEdge = clamp((onsetEdgeRatio - 0.12) / (0.50 - 0.12), 0, 1);

  const onsetRawScore = (0.40 * sRise + 0.30 * sSlope + 0.20 * sEarly + 0.10 * sEdge) * 100;
  const phrase = computePhraseScore(env, zcr, hfRatio, noiseFloor, t10Idx);
  const rawScore = (1 - phrase.phraseWeight) * onsetRawScore + phrase.phraseWeight * phrase.phraseScore;
  const tightnessScore = Math.round(clamp(rawScore + calibrationOffset, 0, 100));

  const zoom = extractZoomData(samples, sampleRate, normEnv, hopSize, hopMs, t10Idx, riseTimeMs);

  return {
    ok: true,
    onsetType: 'vowel',
    tightnessScore,
    rawScore,
    metrics: {
      riseTimeMs: Math.round(riseTimeMs * 10) / 10,
      maxAttackSlope: Math.round(maxAttackSlope * 1000) / 1000,
      earlyEnergyRatio: Math.round(earlyEnergyRatio * 1000) / 1000,
      onsetEdgeRatio: Math.round(onsetEdgeRatio * 1000) / 1000,
      aspirationMs: 0,
      onsetScore: Math.round(onsetRawScore),
      phraseScore: Math.round(phrase.phraseScore),
    },
    subScores: {
      sRise: Math.round(sRise * 100),
      sSlope: Math.round(sSlope * 100),
      sEarly: Math.round(sEarly * 100),
      sEdge: Math.round(sEdge * 100),
    },
    zoom: {
      waveform: zoom.waveform,
      envelope: zoom.envelope,
      riseStartMs: zoom.riseStartMs,
      riseEndMs: zoom.riseEndMs,
      startMs: zoom.startMs,
      endMs: zoom.endMs,
    },
    onsetSample: zoom.onsetSample,
    sampleRate,
  };
}

export function verdictFromNativeScore(nativeScore) {
  if (nativeScore >= 58) return 'clear';
  if (nativeScore >= 42) return 'close';
  return 'habit';
}

export function rankFromResult(clearCount, total, avgNative) {
  if (!total || total <= 0) return 'C';
  if (clearCount >= total) return 'S';
  if (clearCount >= Math.max(1, total - 1) || (clearCount === 3 && avgNative >= 66)) return 'A';
  if (clearCount >= 2) return 'B';
  return 'C';
}

function createRng(seed) {
  let s = seed >>> 0;
  return function next() {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generate a synthetic voice-like signal for demos & automated tests.
 *
 * @param {'soft' | 'naturalSoft' | 'tight' | 'jpPlosive' | 'zhPlosive' | 'jpPhrase' | 'zhPhrase'} type
 * @param {number} [sampleRate=44100]
 * @returns {Float32Array}
 */
export function generateSyntheticWave(type = 'soft', sampleRate = 44100) {
  const isPhrase = type === 'jpPhrase' || type === 'zhPhrase';
  const durationSec = isPhrase ? 1.45 : 1.0;
  const totalSamples = Math.round(sampleRate * durationSec);
  const samples = new Float32Array(totalSamples);
  const seeds = {
    soft: 20261221,
    tight: 20261222,
    naturalSoft: 20261223,
    jpPlosive: 20261224,
    zhPlosive: 20261225,
    jpPhrase: 20261226,
    zhPhrase: 20261227,
  };
  const rng = createRng(seeds[type] || 20261221);

  const f0 = 165;
  const onsetSec = 0.25;
  const endSec = isPhrase ? 1.32 : 0.85;
  const noiseLevel = 0.0025;

  let prevNoise = 0;

  if (isPhrase) {
    const isZh = type === 'zhPhrase';
    // 4 syllables across ~1.07s
    const sylStarts = [0.25, 0.52, 0.79, 1.05];
    const sylLen = isZh ? 0.23 : 0.265;
    const aspDur = isZh ? 0.085 : 0.022;
    const aspAmp = isZh ? 0.20 : 0.048;
    const vowelAttack = isZh ? 0.012 : 0.048;

    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const bgNoise = (rng() * 2 - 1) * noiseLevel;
      let sig = 0;

      for (let s = 0; s < sylStarts.length; s++) {
        const sStart = sylStarts[s];
        const sEnd = sStart + sylLen;
        if (t < sStart || t > sEnd) continue;

        const dt = t - sStart;
        const rem = sEnd - t;
        const rel = rem < (isZh ? 0.035 : 0.055) ? Math.sin((rem / (isZh ? 0.035 : 0.055)) * (Math.PI / 2)) : 1.0;

        if (dt < aspDur) {
          const white = rng() * 2 - 1;
          const hpNoise = (white - prevNoise) * 0.7;
          prevNoise = white;
          const bEnv = dt < 0.006 ? 1.0 : Math.exp(-(dt - 0.006) / (isZh ? 0.052 : 0.014));
          sig += hpNoise * bEnv * aspAmp * rel;
        }

        if (dt >= aspDur - 0.004) {
          const vdt = Math.max(0, dt - (aspDur - 0.004));
          const vEnv =
            vdt < vowelAttack ? 0.5 * (1 - Math.cos(Math.PI * (vdt / vowelAttack))) * 0.45 : 0.45;
          const pitch = f0 * (isZh ? (s % 2 === 0 ? 1.18 : 0.92) : 1.0);
          const base =
            0.55 * Math.sin(2 * Math.PI * pitch * vdt) +
            0.28 * Math.sin(2 * Math.PI * pitch * 2 * vdt) +
            0.14 * Math.sin(2 * Math.PI * pitch * 3 * vdt) +
            0.06 * Math.sin(2 * Math.PI * pitch * 4 * vdt);
          sig += vEnv * rel * base;
        }
      }

      samples[i] = bgNoise + sig;
    }

    return samples;
  }

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const bgNoise = (rng() * 2 - 1) * noiseLevel;

    if (t < onsetSec || t > endSec) {
      samples[i] = bgNoise;
      continue;
    }

    const dt = t - onsetSec;
    const rem = endSec - t;
    const releaseEnv = rem < 0.08 ? Math.sin((rem / 0.08) * (Math.PI / 2)) : 1.0;

    if (type === 'jpPlosive' || type === 'zhPlosive') {
      const isZh = type === 'zhPlosive';
      const aspDur = isZh ? 0.092 : 0.026;
      const aspAmp = isZh ? 0.19 : 0.055;
      const vowelAttack = isZh ? 0.014 : 0.036;

      let sig = 0;
      if (dt < aspDur) {
        const white = rng() * 2 - 1;
        const hpNoise = (white - prevNoise) * 0.7;
        prevNoise = white;
        const burstEnv = dt < 0.006 ? 1.0 : Math.exp(-(dt - 0.006) / (isZh ? 0.055 : 0.016));
        sig += hpNoise * burstEnv * aspAmp;
      }

      if (dt >= aspDur - 0.004) {
        const vdt = Math.max(0, dt - (aspDur - 0.004));
        const vEnv =
          vdt < vowelAttack ? 0.5 * (1 - Math.cos(Math.PI * (vdt / vowelAttack))) * 0.45 : 0.45;
        const base =
          0.55 * Math.sin(2 * Math.PI * f0 * vdt) +
          0.28 * Math.sin(2 * Math.PI * f0 * 2 * vdt) +
          0.14 * Math.sin(2 * Math.PI * f0 * 3 * vdt) +
          0.06 * Math.sin(2 * Math.PI * f0 * 4 * vdt);
        sig += vEnv * base;
      }

      samples[i] = bgNoise + releaseEnv * sig;
      continue;
    }

    const base =
      0.55 * Math.sin(2 * Math.PI * f0 * dt) +
      0.28 * Math.sin(2 * Math.PI * f0 * 2 * dt) +
      0.14 * Math.sin(2 * Math.PI * f0 * 3 * dt) +
      0.06 * Math.sin(2 * Math.PI * f0 * 4 * dt);

    let env = 0;
    let burst = 0;

    if (type === 'tight') {
      const attack = 1 - Math.exp(-dt / 0.0045);
      const transient = 0.28 * Math.exp(-dt / 0.028);
      env = (attack + transient) * 0.42;

      if (dt < 0.03) {
        const bEnv = Math.exp(-dt / 0.011);
        const hfTone = Math.sin(2 * Math.PI * 2400 * dt) * 0.35;
        const hfNoise = (rng() * 2 - 1) * 0.75;
        burst = bEnv * (hfNoise + hfTone) * 0.22;
      }
    } else if (type === 'naturalSoft') {
      const attackDur = 0.056;
      env = dt < attackDur ? 0.5 * (1 - Math.cos(Math.PI * (dt / attackDur))) * 0.45 : 0.45;
    } else {
      const attackDur = 0.09;
      env = dt < attackDur ? 0.5 * (1 - Math.cos(Math.PI * (dt / attackDur))) * 0.45 : 0.45;
    }

    samples[i] = bgNoise + releaseEnv * (env * base + burst);
  }

  return samples;
}
