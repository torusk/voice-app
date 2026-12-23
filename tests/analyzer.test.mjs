import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeOnset,
  generateSyntheticWave,
  rankFromResult,
  verdictFromNativeScore,
} from '../src/analyzer.js';

const SAMPLE_RATE = 44100;

function scaleWave(samples, gain) {
  const out = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    out[i] = samples[i] * gain;
  }
  return out;
}

function prependSilence(samples, extraSec, sampleRate) {
  const extraSamples = Math.round(extraSec * sampleRate);
  const out = new Float32Array(samples.length + extraSamples);
  out.set(samples, extraSamples);
  return out;
}

test('synthetic soft wave (~90ms) scores comfortably soft (<= 25)', () => {
  const soft = generateSyntheticWave('soft', SAMPLE_RATE);
  const res = analyzeOnset(soft, SAMPLE_RATE);
  assert.equal(res.ok, true);
  assert.ok(
    res.tightnessScore <= 25,
    `Expected soft score <= 25, got ${res.tightnessScore} (metrics=${JSON.stringify(res.metrics)}, sub=${JSON.stringify(res.subScores)})`
  );
  assert.ok(res.zoom.envelope.length > 50);
  assert.ok(res.zoom.waveform.length >= 200);
});

test('synthetic naturalSoft wave (~48ms conversational Japanese) lands in soft zone (<= 42)', () => {
  const naturalSoft = generateSyntheticWave('naturalSoft', SAMPLE_RATE);
  const res = analyzeOnset(naturalSoft, SAMPLE_RATE);
  assert.equal(res.ok, true);
  assert.ok(
    res.tightnessScore <= 42,
    `Expected naturalSoft score <= 42, got ${res.tightnessScore} (metrics=${JSON.stringify(res.metrics)}, sub=${JSON.stringify(res.subScores)})`
  );
});

test('synthetic tight wave lands in Chinese tight zone (>= 68)', () => {
  const tight = generateSyntheticWave('tight', SAMPLE_RATE);
  const res = analyzeOnset(tight, SAMPLE_RATE);
  assert.equal(res.ok, true);
  assert.ok(
    res.tightnessScore >= 68,
    `Expected tight score >= 68, got ${res.tightnessScore} (metrics=${JSON.stringify(res.metrics)}, sub=${JSON.stringify(res.subScores)})`
  );
});

test('clear separation between tight and soft / naturalSoft waves', () => {
  const softRes = analyzeOnset(generateSyntheticWave('soft', SAMPLE_RATE), SAMPLE_RATE);
  const natRes = analyzeOnset(generateSyntheticWave('naturalSoft', SAMPLE_RATE), SAMPLE_RATE);
  const tightRes = analyzeOnset(generateSyntheticWave('tight', SAMPLE_RATE), SAMPLE_RATE);
  assert.equal(softRes.ok, true);
  assert.equal(natRes.ok, true);
  assert.equal(tightRes.ok, true);

  const diffSoft = tightRes.tightnessScore - softRes.tightnessScore;
  const diffNat = tightRes.tightnessScore - natRes.tightnessScore;
  assert.ok(diffSoft >= 45, `Expected tight - soft >= 45, got ${diffSoft}`);
  assert.ok(
    diffNat >= 28,
    `Expected tight - naturalSoft >= 28, got ${diffNat} (${tightRes.tightnessScore} - ${natRes.tightnessScore})`
  );
});

test('silence and very quiet noise are rejected with too_quiet', () => {
  const silence = new Float32Array(SAMPLE_RATE);
  assert.deepEqual(analyzeOnset(silence, SAMPLE_RATE), { ok: false, reason: 'too_quiet' });

  const tiny = new Float32Array(SAMPLE_RATE);
  for (let i = 0; i < tiny.length; i++) {
    tiny[i] = Math.sin(i * 0.05) * 0.002;
  }
  assert.deepEqual(analyzeOnset(tiny, SAMPLE_RATE), { ok: false, reason: 'too_quiet' });
});

test('amplitude scaling invariance (0.35x and 1.8x within 3 points)', () => {
  for (const kind of ['soft', 'naturalSoft', 'tight']) {
    const base = generateSyntheticWave(kind, SAMPLE_RATE);
    const baseRes = analyzeOnset(base, SAMPLE_RATE);
    const quietRes = analyzeOnset(scaleWave(base, 0.35), SAMPLE_RATE);
    const loudRes = analyzeOnset(scaleWave(base, 1.8), SAMPLE_RATE);

    assert.equal(baseRes.ok, true);
    assert.equal(quietRes.ok, true);
    assert.equal(loudRes.ok, true);

    assert.ok(
      Math.abs(quietRes.tightnessScore - baseRes.tightnessScore) <= 3,
      `${kind} 0.35x drift: ${quietRes.tightnessScore} vs ${baseRes.tightnessScore}`
    );
    assert.ok(
      Math.abs(loudRes.tightnessScore - baseRes.tightnessScore) <= 3,
      `${kind} 1.8x drift: ${loudRes.tightnessScore} vs ${baseRes.tightnessScore}`
    );
  }
});

test('leading silence invariance (0.2s vs 0.6s extra silence within 3 points)', () => {
  for (const kind of ['soft', 'naturalSoft', 'tight']) {
    const base = generateSyntheticWave(kind, SAMPLE_RATE);
    const baseRes = analyzeOnset(base, SAMPLE_RATE);
    const p200 = analyzeOnset(prependSilence(base, 0.2, SAMPLE_RATE), SAMPLE_RATE);
    const p600 = analyzeOnset(prependSilence(base, 0.6, SAMPLE_RATE), SAMPLE_RATE);

    assert.equal(p200.ok, true);
    assert.equal(p600.ok, true);

    assert.ok(
      Math.abs(p200.tightnessScore - baseRes.tightnessScore) <= 3,
      `${kind} +200ms drift: ${p200.tightnessScore} vs ${baseRes.tightnessScore}`
    );
    assert.ok(
      Math.abs(p600.tightnessScore - baseRes.tightnessScore) <= 3,
      `${kind} +600ms drift: ${p600.tightnessScore} vs ${baseRes.tightnessScore}`
    );
    assert.ok(
      Math.abs(p600.metrics.riseTimeMs - p200.metrics.riseTimeMs) <= 4,
      `${kind} riseTimeMs drift: ${p600.metrics.riseTimeMs} vs ${p200.metrics.riseTimeMs}`
    );
  }
});

test('calibrationOffset shifts score accurately and clamps to [0, 100]', () => {
  const soft = generateSyntheticWave('soft', SAMPLE_RATE);
  const tight = generateSyntheticWave('tight', SAMPLE_RATE);

  const s0 = analyzeOnset(soft, SAMPLE_RATE, { calibrationOffset: 0 });
  const sPlus = analyzeOnset(soft, SAMPLE_RATE, { calibrationOffset: 10 });
  const sMinus = analyzeOnset(soft, SAMPLE_RATE, { calibrationOffset: -20 });
  assert.equal(sPlus.tightnessScore, Math.min(100, Math.round(s0.rawScore + 10)));
  assert.ok(sMinus.tightnessScore >= 0 && sMinus.tightnessScore <= 100);

  const tPlus = analyzeOnset(tight, SAMPLE_RATE, { calibrationOffset: 20 });
  assert.ok(tPlus.tightnessScore >= 0 && tPlus.tightnessScore <= 100);
});

test('plosive jpPlosive scores in soft/natural Japanese zone (<= 42)', () => {
  const jp = generateSyntheticWave('jpPlosive', SAMPLE_RATE);
  const res = analyzeOnset(jp, SAMPLE_RATE, { onsetType: 'plosive' });
  assert.equal(res.ok, true);
  assert.equal(res.onsetType, 'plosive');
  assert.ok(
    res.tightnessScore <= 42,
    `Expected jpPlosive score <= 42, got ${res.tightnessScore} (metrics=${JSON.stringify(res.metrics)}, sub=${JSON.stringify(res.subScores)})`
  );
});

test('plosive zhPlosive scores in tight/aspirated Chinese zone (>= 68)', () => {
  const zh = generateSyntheticWave('zhPlosive', SAMPLE_RATE);
  const res = analyzeOnset(zh, SAMPLE_RATE, { onsetType: 'plosive' });
  assert.equal(res.ok, true);
  assert.equal(res.onsetType, 'plosive');
  assert.ok(
    res.tightnessScore >= 68,
    `Expected zhPlosive score >= 68, got ${res.tightnessScore} (metrics=${JSON.stringify(res.metrics)}, sub=${JSON.stringify(res.subScores)})`
  );
  assert.ok(res.metrics.aspirationMs >= 70, `Expected aspirationMs >= 70, got ${res.metrics.aspirationMs}`);
});

test('clear separation between zhPlosive and jpPlosive (>= 30)', () => {
  const jpRes = analyzeOnset(generateSyntheticWave('jpPlosive', SAMPLE_RATE), SAMPLE_RATE, {
    onsetType: 'plosive',
  });
  const zhRes = analyzeOnset(generateSyntheticWave('zhPlosive', SAMPLE_RATE), SAMPLE_RATE, {
    onsetType: 'plosive',
  });
  const diff = zhRes.tightnessScore - jpRes.tightnessScore;
  assert.ok(diff >= 30, `Expected zhPlosive - jpPlosive >= 30, got ${diff} (${zhRes.tightnessScore} - ${jpRes.tightnessScore})`);
});

test('plosive amplitude scaling and leading silence invariance (within 3 points)', () => {
  for (const kind of ['jpPlosive', 'zhPlosive']) {
    const base = generateSyntheticWave(kind, SAMPLE_RATE);
    const baseRes = analyzeOnset(base, SAMPLE_RATE, { onsetType: 'plosive' });
    const quietRes = analyzeOnset(scaleWave(base, 0.35), SAMPLE_RATE, { onsetType: 'plosive' });
    const loudRes = analyzeOnset(scaleWave(base, 1.8), SAMPLE_RATE, { onsetType: 'plosive' });
    const p200 = analyzeOnset(prependSilence(base, 0.2, SAMPLE_RATE), SAMPLE_RATE, {
      onsetType: 'plosive',
    });
    const p600 = analyzeOnset(prependSilence(base, 0.6, SAMPLE_RATE), SAMPLE_RATE, {
      onsetType: 'plosive',
    });

    assert.ok(
      Math.abs(quietRes.tightnessScore - baseRes.tightnessScore) <= 3,
      `${kind} 0.35x drift: ${quietRes.tightnessScore} vs ${baseRes.tightnessScore}`
    );
    assert.ok(
      Math.abs(loudRes.tightnessScore - baseRes.tightnessScore) <= 3,
      `${kind} 1.8x drift: ${loudRes.tightnessScore} vs ${baseRes.tightnessScore}`
    );
    assert.ok(
      Math.abs(p200.tightnessScore - baseRes.tightnessScore) <= 3,
      `${kind} +200ms drift: ${p200.tightnessScore} vs ${baseRes.tightnessScore}`
    );
    assert.ok(
      Math.abs(p600.tightnessScore - baseRes.tightnessScore) <= 3,
      `${kind} +600ms drift: ${p600.tightnessScore} vs ${baseRes.tightnessScore}`
    );
  }
});

test('whole-phrase jpPhrase scores in Japanese zone (<= 42)', () => {
  const jp = generateSyntheticWave('jpPhrase', SAMPLE_RATE);
  const res = analyzeOnset(jp, SAMPLE_RATE, { onsetType: 'plosive' });
  assert.equal(res.ok, true);
  assert.ok(
    res.tightnessScore <= 42,
    `Expected jpPhrase score <= 42, got ${res.tightnessScore} (metrics=${JSON.stringify(res.metrics)})`
  );
});

test('whole-phrase zhPhrase scores in Chinese zone (>= 68) with clear separation', () => {
  const jp = generateSyntheticWave('jpPhrase', SAMPLE_RATE);
  const zh = generateSyntheticWave('zhPhrase', SAMPLE_RATE);
  const jpRes = analyzeOnset(jp, SAMPLE_RATE, { onsetType: 'plosive' });
  const zhRes = analyzeOnset(zh, SAMPLE_RATE, { onsetType: 'plosive' });
  assert.equal(zhRes.ok, true);
  assert.ok(
    zhRes.tightnessScore >= 68,
    `Expected zhPhrase score >= 68, got ${zhRes.tightnessScore} (metrics=${JSON.stringify(zhRes.metrics)})`
  );
  const diff = zhRes.tightnessScore - jpRes.tightnessScore;
  assert.ok(diff >= 32, `Expected zhPhrase - jpPhrase >= 32, got ${diff}`);
});

test('whole-phrase amplitude scaling and leading silence invariance (within 3 points)', () => {
  for (const kind of ['jpPhrase', 'zhPhrase']) {
    const base = generateSyntheticWave(kind, SAMPLE_RATE);
    const baseRes = analyzeOnset(base, SAMPLE_RATE, { onsetType: 'plosive' });
    const quietRes = analyzeOnset(scaleWave(base, 0.35), SAMPLE_RATE, { onsetType: 'plosive' });
    const loudRes = analyzeOnset(scaleWave(base, 1.8), SAMPLE_RATE, { onsetType: 'plosive' });
    const p200 = analyzeOnset(prependSilence(base, 0.2, SAMPLE_RATE), SAMPLE_RATE, {
      onsetType: 'plosive',
    });
    const p600 = analyzeOnset(prependSilence(base, 0.6, SAMPLE_RATE), SAMPLE_RATE, {
      onsetType: 'plosive',
    });

    assert.ok(
      Math.abs(quietRes.tightnessScore - baseRes.tightnessScore) <= 3,
      `${kind} 0.35x drift: ${quietRes.tightnessScore} vs ${baseRes.tightnessScore}`
    );
    assert.ok(
      Math.abs(loudRes.tightnessScore - baseRes.tightnessScore) <= 3,
      `${kind} 1.8x drift: ${loudRes.tightnessScore} vs ${baseRes.tightnessScore}`
    );
    assert.ok(
      Math.abs(p200.tightnessScore - baseRes.tightnessScore) <= 3,
      `${kind} +200ms drift: ${p200.tightnessScore} vs ${baseRes.tightnessScore}`
    );
    assert.ok(
      Math.abs(p600.tightnessScore - baseRes.tightnessScore) <= 3,
      `${kind} +600ms drift: ${p600.tightnessScore} vs ${baseRes.tightnessScore}`
    );
  }
});

test('ultra-short click and pure unvoiced noise are rejected', () => {
  const click = new Float32Array(SAMPLE_RATE);
  for (let i = 0; i < Math.floor(SAMPLE_RATE * 0.04); i++) {
    click[Math.floor(SAMPLE_RATE * 0.2) + i] = Math.sin((2 * Math.PI * 400 * i) / SAMPLE_RATE) * 0.5;
  }
  assert.deepEqual(analyzeOnset(click, SAMPLE_RATE), { ok: false, reason: 'too_quiet' });

  let seed = 12345;
  const noise = new Float32Array(SAMPLE_RATE);
  for (let i = 0; i < noise.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    noise[i] = ((seed >>> 16) / 32768 - 1) * 0.25;
  }
  assert.deepEqual(analyzeOnset(noise, SAMPLE_RATE), { ok: false, reason: 'too_quiet' });
});

test('verdict and rank thresholds match iOS Hitokoe', () => {
  assert.equal(verdictFromNativeScore(60), 'clear');
  assert.equal(verdictFromNativeScore(50), 'close');
  assert.equal(verdictFromNativeScore(30), 'habit');

  assert.equal(rankFromResult(5, 5, 75), 'S');
  assert.equal(rankFromResult(4, 5, 65), 'A');
  assert.equal(rankFromResult(2, 5, 50), 'B');
  assert.equal(rankFromResult(0, 5, 30), 'C');
});
