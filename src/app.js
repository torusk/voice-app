/**
 * OnsetLab - Hands-free 5-phrase guided session, zero-emoji SVG UI & direct share card
 */

import { analyzeOnset, generateSyntheticWave } from './analyzer.js?v=10';
import { AudioEngine } from './audio.js?v=10';
import { I18N } from './i18n.js?v=10';
import { PROMPTS } from './prompts.js?v=10';
import { generateShareCard } from './shareCard.js?v=10';
import { drawOnsetGraph } from './visualizer.js?v=10';

const STORAGE_KEYS = {
  lang: 'onsetlab_lang',
  calibration: 'onsetlab_calibration',
};

const AUTO_ADVANCE_MS = 750;

const CHEVRON_SVG =
  '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';

const PLAY_SVG =
  '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>';

const state = {
  lang: loadLang(),
  mode: 'ja', // 'ja' | 'zh'
  phase: 'session', // 'session' | 'summary'
  stepIndex: 0,
  takes: [], // [{ promptId, promptText, samples, sampleRate, result }]
  isDemoSet: false,
  expandedIndex: null,
  referenceSet: null, // { id, mode, avgScore, byPromptId: Map<promptId, result> }
  currentRunId: null,
  calibrationOffset: loadCalibration(),
  labOpen: false,
  micState: 'idle', // 'idle' | 'listening' | 'speaking' | 'advancing'
  sessionActive: false,
  errorKey: null,
};

const audio = new AudioEngine();

let advanceTimer = null;
let advanceResolve = null;
let toastTimer = null;
let cardRenderSeq = 0;
let latestShareBlob = null;
let latestShareDataUrl = null;

const el = {
  modeJa: document.getElementById('mode-ja'),
  modeZh: document.getElementById('mode-zh'),
  langToggle: document.getElementById('lang-toggle'),
  labToggle: document.getElementById('lab-toggle'),
  errorBanner: document.getElementById('error-banner'),
  errorText: document.getElementById('error-text'),
  errorDismiss: document.getElementById('error-dismiss'),
  sessionView: document.getElementById('session-view'),
  heroIntro: document.getElementById('hero-intro'),
  heroTitle: document.getElementById('hero-title'),
  heroSub: document.getElementById('hero-sub'),
  progressSegments: document.getElementById('progress-segments'),
  stepCounter: document.getElementById('step-counter'),
  btnResetSession: document.getElementById('btn-reset-session'),
  promptCard: document.getElementById('prompt-card'),
  promptCue: document.getElementById('prompt-cue'),
  promptText: document.getElementById('prompt-text'),
  promptMeta: document.getElementById('prompt-meta'),
  stepFeedback: document.getElementById('step-feedback'),
  donePills: document.getElementById('done-pills'),
  summaryView: document.getElementById('summary-view'),
  summaryCardImg: document.getElementById('summary-card-img'),
  btnShareConfirm: document.getElementById('btn-share-confirm'),
  labelShareAction: document.getElementById('label-share-action'),
  btnCopyLink: document.getElementById('btn-copy-link'),
  labelCopyLink: document.getElementById('label-copy-link'),
  detailSectionTitle: document.getElementById('detail-section-title'),
  summaryList: document.getElementById('summary-list'),
  dockSession: document.getElementById('dock-session'),
  dockSummary: document.getElementById('dock-summary'),
  volumeRing: document.getElementById('volume-ring'),
  btnRecord: document.getElementById('btn-record'),
  eqBars: document.getElementById('eq-bars'),
  labelRecord: document.getElementById('label-record'),
  btnRestart: document.getElementById('btn-restart'),
  btnSetRef: document.getElementById('btn-set-ref'),
  labelSetRef: document.getElementById('label-set-ref'),
  toast: document.getElementById('toast'),
  labModal: document.getElementById('lab-modal'),
  labTitle: document.getElementById('lab-title'),
  labClose: document.getElementById('lab-close'),
  metricRiseLabel: document.getElementById('metric-rise-label'),
  metricRiseVal: document.getElementById('metric-rise-val'),
  metricSlopeLabel: document.getElementById('metric-slope-label'),
  metricSlopeVal: document.getElementById('metric-slope-val'),
  metricEarlyLabel: document.getElementById('metric-early-label'),
  metricEarlyVal: document.getElementById('metric-early-val'),
  metricEdgeLabel: document.getElementById('metric-edge-label'),
  metricEdgeVal: document.getElementById('metric-edge-val'),
  calibrationLabel: document.getElementById('calibration-label'),
  calibrationValue: document.getElementById('calibration-value'),
  calibrationSlider: document.getElementById('calibration-slider'),
  demoTitle: document.getElementById('demo-title'),
  btnDemoSoft: document.getElementById('btn-demo-soft'),
  btnDemoTight: document.getElementById('btn-demo-tight'),
};

const eqBarNodes = Array.from(el.eqBars.querySelectorAll('i'));

function loadLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.lang);
    if (saved === 'ja' || saved === 'zh-TW') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'ja';
}

function loadCalibration() {
  try {
    const saved = Number(localStorage.getItem(STORAGE_KEYS.calibration));
    if (Number.isFinite(saved)) {
      return Math.max(-20, Math.min(20, Math.round(saved)));
    }
  } catch {
    // Ignore storage errors
  }
  return 0;
}

function t() {
  return I18N[state.lang] || I18N.ja;
}

function toNativeScore(tightnessScore, mode = state.mode) {
  return mode === 'ja' ? Math.max(0, Math.min(100, 100 - tightnessScore)) : tightnessScore;
}

function nativeScoreClass(nativeScore) {
  if (nativeScore >= 55) return 'good';
  if (nativeScore >= 38) return 'mid';
  return 'other';
}

function nativeScoreTag(nativeScore) {
  const dict = t();
  if (state.mode === 'ja') {
    if (nativeScore >= 55) return dict.tagJaHigh;
    if (nativeScore >= 38) return dict.tagJaMid;
    return dict.tagJaLow;
  }
  if (nativeScore >= 55) return dict.tagZhHigh;
  if (nativeScore >= 38) return dict.tagZhMid;
  return dict.tagZhLow;
}

function getTierLabel(avgNativeScore) {
  const dict = t();
  if (state.mode === 'ja') {
    if (avgNativeScore >= 78) return dict.tierJaNative;
    if (avgNativeScore >= 55) return dict.tierJaNatural;
    if (avgNativeScore >= 38) return dict.tierJaMid;
    return dict.tierJaOther;
  }
  if (avgNativeScore >= 75) return dict.tierZhNative;
  if (avgNativeScore >= 55) return dict.tierZhNatural;
  if (avgNativeScore >= 38) return dict.tierZhMid;
  return dict.tierZhOther;
}

function getPromptMeta(item) {
  const meaning = state.lang === 'zh-TW' ? item.meaningZhTw : item.meaningJa;
  if (meaning && item.reading) return `${item.reading} / ${meaning}`;
  return item.reading || meaning || '';
}

function showToast(message) {
  clearTimeout(toastTimer);
  el.toast.textContent = message;
  el.toast.classList.remove('hidden');
  toastTimer = setTimeout(() => {
    el.toast.classList.add('hidden');
  }, 1900);
}

function showError(key) {
  state.errorKey = key;
  renderError();
}

function clearError() {
  state.errorKey = null;
  renderError();
}

function renderError() {
  const dict = t();
  if (!state.errorKey) {
    el.errorBanner.classList.add('hidden');
    return;
  }
  el.errorText.textContent = dict[state.errorKey] || state.errorKey;
  el.errorBanner.classList.remove('hidden');
}

function setLabOpen(open) {
  state.labOpen = open;
  el.labToggle.setAttribute('aria-expanded', String(open));
  el.labModal.classList.toggle('hidden', !open);
  if (open) renderLabMetrics();
}

function updateEqualizer(rms) {
  const active = state.micState === 'speaking';
  const idleBase = state.micState === 'listening' ? 0.14 : 0;
  const level = Math.min(1, Math.max(idleBase, rms * 11));
  const weights = [0.55, 0.85, 1.0, 0.8, 0.5];

  eqBarNodes.forEach((bar, i) => {
    const jitter = active ? 0.85 + Math.sin(performance.now() / 65 + i * 1.4) * 0.15 : 1;
    const h = Math.round(5 + level * 15 * weights[i] * jitter);
    bar.style.height = `${h}px`;
  });

  const ringScale = active ? 1 + Math.min(0.24, rms * 2.2) : 1;
  el.volumeRing.style.transform = `scale(${ringScale.toFixed(3)})`;
}

function cancelAdvanceWait() {
  if (advanceTimer) {
    clearTimeout(advanceTimer);
    advanceTimer = null;
  }
  if (advanceResolve) {
    const done = advanceResolve;
    advanceResolve = null;
    done(false);
  }
}

function waitAdvance(ms) {
  cancelAdvanceWait();
  return new Promise((resolve) => {
    advanceResolve = resolve;
    advanceTimer = setTimeout(() => {
      advanceTimer = null;
      advanceResolve = null;
      resolve(true);
    }, ms);
  });
}

function pauseHandsFree() {
  state.sessionActive = false;
  cancelAdvanceWait();
  audio.closeSession();
  state.micState = 'idle';
  el.promptCard.classList.remove('is-speaking', 'advancing');
  updateEqualizer(0);
  renderMicButton();
  renderHeroIntro();
}

function resetSession() {
  pauseHandsFree();
  audio.stopPlayback();
  state.phase = 'session';
  state.stepIndex = 0;
  state.takes = [];
  state.isDemoSet = false;
  state.expandedIndex = null;
  state.currentRunId = null;
  latestShareBlob = null;
  latestShareDataUrl = null;
  el.stepFeedback.classList.add('hidden');
  clearError();
  renderAll();
}

function renderHeroIntro() {
  const dict = t();
  const show = state.phase === 'session' && state.takes.length === 0 && state.micState === 'idle';
  el.heroIntro.classList.toggle('hidden', !show);
  el.heroTitle.textContent = dict.heroTitle;
  el.heroSub.textContent = dict.heroSub;
}

function renderMicButton() {
  const dict = t();
  el.btnRecord.dataset.state = state.micState;
  el.volumeRing.classList.toggle('active', state.micState === 'speaking');
  el.promptCard.classList.toggle('is-speaking', state.micState === 'speaking');

  if (state.micState === 'idle') {
    el.labelRecord.textContent = state.takes.length > 0 ? dict.btnResume : dict.btnStart;
    updateEqualizer(0);
  } else if (state.micState === 'listening') {
    el.labelRecord.textContent = dict.btnListening;
    updateEqualizer(0);
  } else if (state.micState === 'speaking') {
    el.labelRecord.textContent = dict.btnSpeaking;
  } else if (state.micState === 'advancing') {
    el.labelRecord.textContent = dict.btnNextStep;
    updateEqualizer(0);
  }
}

function renderSessionView() {
  const dict = t();
  const prompts = PROMPTS[state.mode];
  const current = prompts[Math.min(state.stepIndex, prompts.length - 1)];

  renderHeroIntro();

  const segs = el.progressSegments.querySelectorAll('.seg');
  segs.forEach((seg, idx) => {
    seg.className = 'seg';
    if (idx < state.takes.length) seg.classList.add('done');
    else if (idx === state.stepIndex) seg.classList.add('current');
  });

  el.stepCounter.textContent = `${Math.min(state.stepIndex + 1, prompts.length)} / ${prompts.length}`;
  el.btnResetSession.classList.toggle('hidden', state.takes.length === 0);
  el.btnResetSession.setAttribute('aria-label', dict.resetAria);

  el.promptCue.textContent = dict.promptCue;
  el.promptText.textContent = current.text;
  el.promptMeta.textContent = getPromptMeta(current);

  if (state.takes.length === 0) {
    el.donePills.classList.add('hidden');
    el.donePills.innerHTML = '';
  } else {
    el.donePills.classList.remove('hidden');
    el.donePills.innerHTML = '';
    for (const take of state.takes) {
      const ns = toNativeScore(take.result.tightnessScore);
      const pill = document.createElement('span');
      pill.className = 'done-pill';
      const label = document.createTextNode(`${take.promptText} `);
      const num = document.createElement('strong');
      num.className = nativeScoreClass(ns);
      num.textContent = `${ns}${dict.scoreUnit}`;
      pill.appendChild(label);
      pill.appendChild(num);
      el.donePills.appendChild(pill);
    }
  }
}

function computeSummaryStats() {
  const tightnessScores = state.takes.map((item) => item.result.tightnessScore);
  const avgTightness = Math.round(
    tightnessScores.reduce((a, b) => a + b, 0) / tightnessScores.length
  );
  const nativeScores = tightnessScores.map((s) => toNativeScore(s));
  const avgNativeScore = Math.round(nativeScores.reduce((a, b) => a + b, 0) / nativeScores.length);

  let bestIndex = 0;
  let watchIndex = 0;
  for (let i = 1; i < nativeScores.length; i++) {
    if (nativeScores[i] > nativeScores[bestIndex]) bestIndex = i;
    if (nativeScores[i] < nativeScores[watchIndex]) watchIndex = i;
  }

  return { avgNativeScore, avgTightness, bestIndex, watchIndex };
}

function buildInsight(avgNativeScore, bestTake, watchTake) {
  const dict = t();
  const best = bestTake.promptText;
  const watch = watchTake.promptText;
  const watchNative = toNativeScore(watchTake.result.tightnessScore);

  if (state.mode === 'ja') {
    if (avgNativeScore >= 55 && watchNative >= 48) {
      return dict.insightJaGood.replace('{best}', best);
    }
    if (avgNativeScore < 42) {
      return dict.insightJaTight.replace('{watch}', watch);
    }
    return dict.insightJaMixed.replace('{best}', best).replace('{watch}', watch);
  }

  if (avgNativeScore >= 55 && watchNative >= 48) {
    return dict.insightZhGood.replace('{best}', best);
  }
  if (avgNativeScore < 42) {
    return dict.insightZhSoft.replace('{watch}', watch);
  }
  return dict.insightZhMixed.replace('{best}', best).replace('{watch}', watch);
}

function getRefCompareInfo(avgNativeScore) {
  const dict = t();
  const ref = state.referenceSet && state.referenceSet.mode === state.mode ? state.referenceSet : null;
  const isCurrentRef = ref && state.currentRunId && ref.id === state.currentRunId;
  if (!ref || isCurrentRef) return { ref, isCurrentRef, text: '' };

  const delta = avgNativeScore - ref.avgNativeScore;
  const absDiff = Math.abs(delta);
  if (absDiff <= 6) {
    return { ref, isCurrentRef, text: dict.refCompareSame.replace('{diff}', String(absDiff)) };
  }
  if (delta > 6) {
    return { ref, isCurrentRef, text: dict.refCompareCloser.replace('{diff}', String(delta)) };
  }
  return { ref, isCurrentRef, text: dict.refCompareFurther.replace('{diff}', String(absDiff)) };
}

async function renderInlineShareCard(avgNativeScore, avgTightness, bestIndex, watchIndex, refInfo) {
  const dict = t();
  const seq = ++cardRenderSeq;
  const insight = buildInsight(avgNativeScore, state.takes[bestIndex], state.takes[watchIndex]);
  const enrichedTakes = state.takes.map((take) => ({
    ...take,
    nativeScore: toNativeScore(take.result.tightnessScore),
  }));

  const { blob, dataUrl } = await generateShareCard({
    mode: state.mode,
    avgNativeScore,
    avgTightness,
    tierLabel: getTierLabel(avgNativeScore),
    insight,
    takes: enrichedTakes,
    bestIndex,
    watchIndex,
    refCompareText: refInfo.text,
    dict,
  });

  if (seq !== cardRenderSeq) return;
  latestShareBlob = blob;
  latestShareDataUrl = dataUrl;
  el.summaryCardImg.src = dataUrl;
}

function renderSummaryView() {
  const dict = t();
  if (state.takes.length === 0) return;

  const { avgNativeScore, avgTightness, bestIndex, watchIndex } = computeSummaryStats();
  const refInfo = getRefCompareInfo(avgNativeScore);

  el.labelShareAction.textContent = dict.btnShareAction;
  el.labelCopyLink.textContent = dict.btnCopyLink;
  el.detailSectionTitle.textContent = dict.detailSectionTitle;
  el.btnRestart.textContent = dict.btnRestart;
  el.btnSetRef.classList.toggle('active', Boolean(refInfo.isCurrentRef));
  el.labelSetRef.textContent = refInfo.isCurrentRef ? dict.btnClearRef : dict.btnSetRef;

  renderInlineShareCard(avgNativeScore, avgTightness, bestIndex, watchIndex, refInfo);

  el.summaryList.innerHTML = '';
  state.takes.forEach((take, idx) => {
    const score = take.result.tightnessScore;
    const ns = toNativeScore(score);
    const cls = nativeScoreClass(ns);
    const isExpanded = state.expandedIndex === idx;

    const card = document.createElement('div');
    card.className = `row-card${isExpanded ? ' expanded' : ''}`;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'row-btn';
    btn.setAttribute('aria-expanded', String(isExpanded));

    const left = document.createElement('div');
    left.className = 'row-left';

    const titleLine = document.createElement('div');
    titleLine.className = 'row-title-line';

    const phraseEl = document.createElement('span');
    phraseEl.className = 'row-phrase';
    phraseEl.textContent = take.promptText;
    titleLine.appendChild(phraseEl);

    if (idx === bestIndex) {
      const badge = document.createElement('span');
      badge.className = 'row-badge best';
      badge.textContent = state.mode === 'ja' ? dict.summaryBestJa : dict.summaryBestZh;
      titleLine.appendChild(badge);
    } else if (idx === watchIndex && watchIndex !== bestIndex) {
      const badge = document.createElement('span');
      badge.className = 'row-badge watch';
      badge.textContent = state.mode === 'ja' ? dict.summaryWatchJa : dict.summaryWatchZh;
      titleLine.appendChild(badge);
    }

    const miniBar = document.createElement('div');
    miniBar.className = 'row-mini-bar';
    const miniFill = document.createElement('div');
    miniFill.className = `row-mini-fill ${cls}`;
    miniFill.style.width = `${Math.max(4, Math.min(100, ns))}%`;
    miniBar.appendChild(miniFill);

    left.appendChild(titleLine);
    left.appendChild(miniBar);

    const right = document.createElement('div');
    right.className = 'row-right';
    const scoreEl = document.createElement('strong');
    scoreEl.className = `row-score ${cls}`;
    scoreEl.textContent = `${ns}${dict.scoreUnit}`;
    const caretEl = document.createElement('span');
    caretEl.className = 'row-caret';
    caretEl.innerHTML = CHEVRON_SVG;
    right.appendChild(scoreEl);
    right.appendChild(caretEl);

    btn.appendChild(left);
    btn.appendChild(right);
    btn.addEventListener('click', () => {
      state.expandedIndex = state.expandedIndex === idx ? null : idx;
      renderSummaryView();
      renderLabMetrics();
    });

    card.appendChild(btn);

    if (isExpanded) {
      const detail = document.createElement('div');
      detail.className = 'row-detail';

      const refZoom =
        refInfo.ref && !refInfo.isCurrentRef
          ? refInfo.ref.byPromptId.get(take.promptId)?.zoom || null
          : null;

      const legend = document.createElement('div');
      legend.className = 'detail-legend';
      const curItem = document.createElement('span');
      curItem.className = 'legend-item';
      curItem.innerHTML = `<i class="legend-dot"></i><span>${dict.legendCurrent}</span>`;
      legend.appendChild(curItem);
      if (refZoom) {
        const refItem = document.createElement('span');
        refItem.className = 'legend-item';
        refItem.innerHTML = `<i class="legend-dash"></i><span>${dict.legendRef}</span>`;
        legend.appendChild(refItem);
      }

      const canvasWrap = document.createElement('div');
      canvasWrap.className = 'detail-canvas-wrap';
      const canvas = document.createElement('canvas');
      canvas.className = 'detail-canvas';
      canvasWrap.appendChild(canvas);

      const actions = document.createElement('div');
      actions.className = 'detail-actions';
      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'action-btn';
      playBtn.innerHTML = `${PLAY_SVG}<span>${dict.btnPlay}</span>`;
      playBtn.addEventListener('click', () => playTake(take, 1.0));

      const slowBtn = document.createElement('button');
      slowBtn.type = 'button';
      slowBtn.className = 'action-btn';
      slowBtn.textContent = dict.btnSlow;
      slowBtn.addEventListener('click', () => playTake(take, 0.5));

      actions.appendChild(playBtn);
      actions.appendChild(slowBtn);

      detail.appendChild(legend);
      detail.appendChild(canvasWrap);
      detail.appendChild(actions);
      card.appendChild(detail);

      requestAnimationFrame(() => {
        drawOnsetGraph(canvas, take.result.zoom, {
          score,
          referenceZoom: refZoom,
          startLabel: dict.graphStartLabel,
        });
      });
    }

    el.summaryList.appendChild(card);
  });
}

function renderLabMetrics() {
  const targetTake =
    state.expandedIndex !== null && state.takes[state.expandedIndex]
      ? state.takes[state.expandedIndex]
      : state.takes[state.takes.length - 1] || null;

  if (!targetTake) {
    el.metricRiseVal.textContent = '—';
    el.metricSlopeVal.textContent = '—';
    el.metricEarlyVal.textContent = '—';
    el.metricEdgeVal.textContent = '—';
    return;
  }

  const { metrics } = targetTake.result;
  el.metricRiseVal.textContent = `${metrics.riseTimeMs.toFixed(1)} ms`;
  el.metricSlopeVal.textContent = metrics.maxAttackSlope.toFixed(3);
  el.metricEarlyVal.textContent = metrics.earlyEnergyRatio.toFixed(3);
  el.metricEdgeVal.textContent = metrics.onsetEdgeRatio.toFixed(3);
}

function renderAll() {
  const dict = t();
  document.documentElement.lang = state.lang;
  document.body.dataset.mode = state.mode;

  el.modeJa.textContent = dict.modeJa;
  el.modeZh.textContent = dict.modeZh;
  el.modeJa.classList.toggle('active', state.mode === 'ja');
  el.modeJa.setAttribute('aria-selected', String(state.mode === 'ja'));
  el.modeZh.classList.toggle('active', state.mode === 'zh');
  el.modeZh.setAttribute('aria-selected', String(state.mode === 'zh'));
  el.langToggle.textContent = dict.langToggle;
  el.errorDismiss.textContent = dict.dismissError;

  el.labTitle.textContent = dict.labTitle;
  el.labClose.textContent = dict.closeLabel;
  el.metricRiseLabel.textContent = dict.metricRise;
  el.metricSlopeLabel.textContent = dict.metricSlope;
  el.metricEarlyLabel.textContent = dict.metricEarly;
  el.metricEdgeLabel.textContent = dict.metricEdge;
  el.calibrationLabel.textContent = dict.calibrationLabel;
  el.calibrationSlider.value = String(state.calibrationOffset);
  el.calibrationValue.textContent =
    state.calibrationOffset > 0
      ? `+${state.calibrationOffset}`
      : String(state.calibrationOffset);
  el.demoTitle.textContent = dict.demoTitle;
  el.btnDemoSoft.textContent = dict.demoSoftSet;
  el.btnDemoTight.textContent = dict.demoTightSet;

  const isSummary = state.phase === 'summary';
  el.sessionView.classList.toggle('hidden', isSummary);
  el.summaryView.classList.toggle('hidden', !isSummary);
  el.dockSession.classList.toggle('hidden', isSummary);
  el.dockSummary.classList.toggle('hidden', !isSummary);

  renderError();
  if (isSummary) {
    renderSummaryView();
  } else {
    renderSessionView();
    renderMicButton();
  }
  if (state.labOpen) renderLabMetrics();
}

async function playTake(take, rate = 1.0) {
  if (!take) return;
  clearError();
  try {
    await audio.playBuffer(take.samples, take.sampleRate, rate);
  } catch {
    showError('errPlayback');
  }
}

function reanalyzeAllTakes() {
  for (const take of state.takes) {
    const updated = analyzeOnset(take.samples, take.sampleRate, {
      calibrationOffset: state.calibrationOffset,
      onsetType: take.onsetType || 'vowel',
    });
    if (updated.ok) take.result = updated;
  }
  renderAll();
}

function runDemoSet(targetMode) {
  pauseHandsFree();
  const sampleRate = 44100;
  state.mode = targetMode;
  const prompts = PROMPTS[targetMode];
  const pattern =
    targetMode === 'ja'
      ? ['jpPlosive', 'jpPlosive', 'zhPlosive', 'jpPlosive', 'naturalSoft']
      : ['zhPlosive', 'zhPlosive', 'jpPlosive', 'zhPlosive', 'tight'];

  state.takes = prompts.map((p, idx) => {
    const samples = generateSyntheticWave(pattern[idx], sampleRate);
    const result = analyzeOnset(samples, sampleRate, {
      calibrationOffset: state.calibrationOffset,
      onsetType: p.onsetType,
    });
    return {
      promptId: p.id,
      onsetType: p.onsetType,
      promptText: p.text,
      samples,
      sampleRate,
      result,
    };
  });
  state.stepIndex = prompts.length;
  state.phase = 'summary';
  state.isDemoSet = true;
  state.expandedIndex = null;
  state.currentRunId = `demo-${Date.now()}`;
  clearError();
  setLabOpen(false);
  renderAll();
}

async function runHandsFreeSession() {
  if (state.sessionActive || state.phase !== 'session') return;
  clearError();
  audio.stopPlayback();

  state.sessionActive = true;
  state.micState = 'listening';
  renderHeroIntro();
  renderMicButton();

  try {
    await audio.openSession();
  } catch (err) {
    state.sessionActive = false;
    state.micState = 'idle';
    renderHeroIntro();
    renderMicButton();

    if (err?.code === 'INSECURE_CONTEXT') showError('errInsecure');
    else if (err?.code === 'MIC_DENIED') showError('errMicDenied');
    else showError('errUnsupported');
    return;
  }

  const prompts = PROMPTS[state.mode];

  while (state.sessionActive && state.phase === 'session' && state.stepIndex < prompts.length) {
    state.micState = 'listening';
    renderMicButton();

    const cap = await audio.captureUtterance({
      onLevel(rms) {
        updateEqualizer(rms);
      },
      onStateChange(next) {
        if (!state.sessionActive) return;
        state.micState = next;
        renderMicButton();
      },
    });

    if (!state.sessionActive || cap.status === 'aborted') {
      break;
    }

    if (cap.status === 'timeout') {
      pauseHandsFree();
      showError('errTimeout');
      break;
    }

    if (cap.status === 'captured') {
      const currentPrompt = prompts[state.stepIndex];
      const result = analyzeOnset(cap.samples, cap.sampleRate, {
        calibrationOffset: state.calibrationOffset,
        onsetType: currentPrompt.onsetType,
      });

      if (!result.ok) {
        showError('errTooQuiet');
        continue;
      }

      clearError();
      state.takes[state.stepIndex] = {
        promptId: currentPrompt.id,
        onsetType: currentPrompt.onsetType,
        promptText: currentPrompt.text,
        samples: cap.samples,
        sampleRate: cap.sampleRate,
        result,
      };

      const ns = toNativeScore(result.tightnessScore);
      const cls = nativeScoreClass(ns);
      el.stepFeedback.textContent = `${ns}${t().scoreUnit} / ${nativeScoreTag(ns)}`;
      el.stepFeedback.className = `step-feedback ${cls}`;
      el.promptCard.classList.remove('is-speaking');
      el.promptCard.classList.add('advancing');

      state.micState = 'advancing';
      renderSessionView();
      renderMicButton();
      if (state.labOpen) renderLabMetrics();

      const completed = await waitAdvance(AUTO_ADVANCE_MS);
      el.stepFeedback.classList.add('hidden');
      el.promptCard.classList.remove('advancing');

      if (!completed || !state.sessionActive) {
        break;
      }

      if (state.stepIndex + 1 >= prompts.length) {
        state.sessionActive = false;
        audio.closeSession();
        state.micState = 'idle';
        state.phase = 'summary';
        state.isDemoSet = false;
        state.expandedIndex = null;
        state.currentRunId = `run-${Date.now()}`;
        renderAll();
        break;
      } else {
        state.stepIndex += 1;
        renderSessionView();
      }
    }
  }
}

async function shareOrDownloadImage() {
  if (!latestShareBlob && !latestShareDataUrl) return;
  const filename = `onsetlab-${state.mode}.png`;

  if (latestShareBlob && navigator.canShare) {
    try {
      const file = new File([latestShareBlob], filename, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'OnsetLab',
        });
        return;
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
  }

  const link = document.createElement('a');
  link.href = latestShareDataUrl || URL.createObjectURL(latestShareBlob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast(t().savedToast);
}

async function copyAppLink() {
  const url = `${window.location.origin}${window.location.pathname}`;
  try {
    await navigator.clipboard.writeText(url);
    showToast(t().copiedToast);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = url;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast(t().copiedToast);
  }
}

// Event bindings
el.btnRecord.addEventListener('click', () => {
  if (state.micState === 'idle') {
    runHandsFreeSession();
  } else {
    pauseHandsFree();
  }
});

el.langToggle.addEventListener('click', () => {
  state.lang = state.lang === 'ja' ? 'zh-TW' : 'ja';
  try {
    localStorage.setItem(STORAGE_KEYS.lang, state.lang);
  } catch {
    // Ignore storage errors
  }
  renderAll();
});

el.errorDismiss.addEventListener('click', clearError);

[el.modeJa, el.modeZh].forEach((tab) => {
  tab.addEventListener('click', () => {
    const nextMode = tab.dataset.mode;
    if (nextMode === state.mode) return;
    state.mode = nextMode;
    resetSession();
  });
});

el.btnResetSession.addEventListener('click', resetSession);
el.btnRestart.addEventListener('click', resetSession);

el.btnSetRef.addEventListener('click', () => {
  if (state.takes.length === 0) return;
  if (state.referenceSet && state.referenceSet.id === state.currentRunId) {
    state.referenceSet = null;
    renderSummaryView();
    return;
  }

  const { avgNativeScore } = computeSummaryStats();
  const byPromptId = new Map();
  for (const take of state.takes) {
    byPromptId.set(take.promptId, take.result);
  }
  state.referenceSet = {
    id: state.currentRunId || `ref-${Date.now()}`,
    mode: state.mode,
    avgNativeScore,
    byPromptId,
  };
  showToast(t().refSetToast);
  renderSummaryView();
});

el.btnShareConfirm.addEventListener('click', shareOrDownloadImage);
el.btnCopyLink.addEventListener('click', copyAppLink);

el.labToggle.addEventListener('click', () => setLabOpen(!state.labOpen));
el.labClose.addEventListener('click', () => setLabOpen(false));
el.labModal.addEventListener('click', (e) => {
  if (e.target === el.labModal) setLabOpen(false);
});

el.calibrationSlider.addEventListener('input', (e) => {
  state.calibrationOffset = Math.max(-20, Math.min(20, Math.round(Number(e.target.value) || 0)));
  el.calibrationValue.textContent =
    state.calibrationOffset > 0
      ? `+${state.calibrationOffset}`
      : String(state.calibrationOffset);
  try {
    localStorage.setItem(STORAGE_KEYS.calibration, String(state.calibrationOffset));
  } catch {
    // Ignore storage errors
  }
  reanalyzeAllTakes();
});

el.btnDemoSoft.addEventListener('click', () => runDemoSet('ja'));
el.btnDemoTight.addEventListener('click', () => runDemoSet('zh'));

let resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (state.phase === 'summary' && state.expandedIndex !== null) {
      renderSummaryView();
    }
  }, 80);
});

renderAll();
