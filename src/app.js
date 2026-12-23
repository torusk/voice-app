/**
 * Hitokoe v14 - Web prototype matching iOS Plan B Editorial design & features
 * Zero %, zero emojis, zero gradients. 40 phrases, Zhuyin/Pinyin, Traditional/Simplified,
 * Reference Audio (1.0x/0.5x), Clear Count + Rank, and Pack Bests.
 */

import {
  analyzeOnset,
  generateSyntheticWave,
  rankFromResult,
  verdictFromNativeScore,
} from './analyzer.js?v=14';
import { AudioEngine } from './audio.js?v=14';
import { I18N } from './i18n.js?v=14';
import {
  PACKS,
  RANDOM_PACK_ID,
  getDisplayText,
  getPackPhrases,
  getVocalTip,
} from './prompts.js?v=14';
import { generateShareCard } from './shareCard.js?v=14';
import { drawOnsetGraph } from './visualizer.js?v=14';

const STORAGE_KEYS = {
  lang: 'hitokoe_lang_v1',
  script: 'hitokoe_script_v1',
  reading: 'hitokoe_reading_v1',
  calibration: 'onsetlab_calibration',
  bests: 'hitokoe_pack_bests_v1',
};

const AUTO_ADVANCE_MS = 750;

const CHEVRON_SVG =
  '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';

const SPEAKER_SVG =
  '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';

const PLAY_SVG =
  '<svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>';

const state = {
  lang: loadPref(STORAGE_KEYS.lang, ['ja', 'zh-TW'], 'ja'),
  chineseScript: loadPref(STORAGE_KEYS.script, ['traditional', 'simplified'], 'traditional'),
  readingStyle: loadPref(STORAGE_KEYS.reading, ['zhuyin', 'pinyin', 'both'], 'both'),
  mode: 'ja',
  selectedPackId: PACKS.ja[0].id,
  sessionPhrases: PACKS.ja[0].phrases,
  phase: 'session',
  stepIndex: 0,
  takes: [],
  isDemoSet: false,
  expandedIndex: null,
  referenceSet: null,
  currentRunId: null,
  calibrationOffset: loadCalibration(),
  packBests: loadPackBests(),
  labOpen: false,
  micState: 'idle',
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
  labToggle: document.getElementById('lab-toggle'),
  packBar: document.getElementById('pack-bar'),
  progressRow: document.getElementById('progress-row'),
  progressPackTitle: document.getElementById('progress-pack-title'),
  progressSegments: document.getElementById('progress-segments'),
  stepCounter: document.getElementById('step-counter'),
  btnResetSession: document.getElementById('btn-reset-session'),
  errorBanner: document.getElementById('error-banner'),
  errorText: document.getElementById('error-text'),
  errorDismiss: document.getElementById('error-dismiss'),
  sessionView: document.getElementById('session-view'),
  heroTitle: document.getElementById('hero-title'),
  promptCard: document.getElementById('prompt-card'),
  promptCue: document.getElementById('prompt-cue'),
  zhInlineToggles: document.getElementById('zh-inline-toggles'),
  btnScriptToggle: document.getElementById('btn-script-toggle'),
  btnReadingToggle: document.getElementById('btn-reading-toggle'),
  promptText: document.getElementById('prompt-text'),
  readingBox: document.getElementById('reading-box'),
  promptMeaning: document.getElementById('prompt-meaning'),
  promptTip: document.getElementById('prompt-tip'),
  btnRefPlay: document.getElementById('btn-ref-play'),
  labelRefPlay: document.getElementById('label-ref-play'),
  btnRefSlow: document.getElementById('btn-ref-slow'),
  stepFeedback: document.getElementById('step-feedback'),
  stepStrip: document.getElementById('step-strip'),
  summaryView: document.getElementById('summary-view'),
  summaryCardImg: document.getElementById('summary-card-img'),
  btnShareConfirm: document.getElementById('btn-share-confirm'),
  labelShareAction: document.getElementById('label-share-action'),
  btnCopyLink: document.getElementById('btn-copy-link'),
  labelCopyLink: document.getElementById('label-copy-link'),
  btnSetRef: document.getElementById('btn-set-ref'),
  labelSetRef: document.getElementById('label-set-ref'),
  detailSectionTitle: document.getElementById('detail-section-title'),
  summaryList: document.getElementById('summary-list'),
  dockSession: document.getElementById('dock-session'),
  dockSummary: document.getElementById('dock-summary'),
  eqBars: document.getElementById('eq-bars'),
  btnRecord: document.getElementById('btn-record'),
  labelRecord: document.getElementById('label-record'),
  btnRestart: document.getElementById('btn-restart'),
  toast: document.getElementById('toast'),
  labModal: document.getElementById('lab-modal'),
  labTitle: document.getElementById('lab-title'),
  labClose: document.getElementById('lab-close'),
  uiLangLabel: document.getElementById('ui-lang-label'),
  uiLangJa: document.getElementById('ui-lang-ja'),
  uiLangZh: document.getElementById('ui-lang-zh'),
  scriptLabel: document.getElementById('script-label'),
  scriptTrad: document.getElementById('script-trad'),
  scriptSimp: document.getElementById('script-simp'),
  readingStyleGroup: document.getElementById('reading-style-group'),
  readingStyleLabel: document.getElementById('reading-style-label'),
  readingZhuyin: document.getElementById('reading-zhuyin'),
  readingPinyin: document.getElementById('reading-pinyin'),
  readingBoth: document.getElementById('reading-both'),
  calibrationLabel: document.getElementById('calibration-label'),
  calibrationValue: document.getElementById('calibration-value'),
  calibrationSlider: document.getElementById('calibration-slider'),
  metricRiseLabel: document.getElementById('metric-rise-label'),
  metricRiseVal: document.getElementById('metric-rise-val'),
  metricSlopeLabel: document.getElementById('metric-slope-label'),
  metricSlopeVal: document.getElementById('metric-slope-val'),
  metricEarlyLabel: document.getElementById('metric-early-label'),
  metricEarlyVal: document.getElementById('metric-early-val'),
  metricEdgeLabel: document.getElementById('metric-edge-label'),
  metricEdgeVal: document.getElementById('metric-edge-val'),
  demoTitle: document.getElementById('demo-title'),
  btnDemoSoft: document.getElementById('btn-demo-soft'),
  btnDemoTight: document.getElementById('btn-demo-tight'),
};

const eqBarNodes = Array.from(el.eqBars.querySelectorAll('i'));

function loadPref(key, allowed, fallback) {
  try {
    const val = localStorage.getItem(key);
    if (allowed.includes(val)) return val;
  } catch {
    // ignore
  }
  return fallback;
}

function savePref(key, val) {
  try {
    localStorage.setItem(key, String(val));
  } catch {
    // ignore
  }
}

function loadCalibration() {
  try {
    const saved = Number(localStorage.getItem(STORAGE_KEYS.calibration));
    if (Number.isFinite(saved)) return Math.max(-20, Math.min(20, Math.round(saved)));
  } catch {
    // ignore
  }
  return 0;
}

function loadPackBests() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.bests) || '{}');
    if (raw && typeof raw === 'object') return raw;
  } catch {
    // ignore
  }
  return {};
}

function savePackBests() {
  try {
    localStorage.setItem(STORAGE_KEYS.bests, JSON.stringify(state.packBests));
  } catch {
    // ignore
  }
}

function t() {
  return I18N[state.lang] || I18N.ja;
}

function toNativeScore(tightnessScore, mode = state.mode) {
  return mode === 'ja' ? Math.max(0, Math.min(100, 100 - tightnessScore)) : tightnessScore;
}

function verdictLabel(verdict, mode = state.mode) {
  const dict = t();
  if (verdict === 'clear') return dict.verdictClear;
  if (verdict === 'close') return dict.verdictClose;
  return mode === 'ja' ? dict.verdictHabitJa : dict.verdictHabitZh;
}

function getTierLabel(avgNative) {
  const dict = t();
  if (state.mode === 'ja') {
    if (avgNative >= 78) return dict.tierJaNative;
    if (avgNative >= 58) return dict.tierJaNatural;
    if (avgNative >= 42) return dict.tierJaMid;
    return dict.tierJaOther;
  }
  if (avgNative >= 75) return dict.tierZhNative;
  if (avgNative >= 58) return dict.tierZhNatural;
  if (avgNative >= 42) return dict.tierZhMid;
  return dict.tierZhOther;
}

function effectiveReadingStyle(mode = state.mode) {
  if (mode === 'zh' && state.chineseScript === 'simplified') return 'pinyin';
  return state.readingStyle;
}

function getActivePackTitle() {
  const dict = t();
  if (state.selectedPackId === RANDOM_PACK_ID) return dict.packRandom;
  const found = (PACKS[state.mode] || []).find((p) => p.id === state.selectedPackId);
  if (!found) return '';
  return state.lang === 'zh-TW' ? found.titleZhTw : found.titleJa;
}

function showToast(message) {
  clearTimeout(toastTimer);
  el.toast.textContent = message;
  el.toast.classList.remove('hidden');
  toastTimer = setTimeout(() => el.toast.classList.add('hidden'), 1900);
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

function stopReferenceSpeech() {
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

function playReference(phrase, slow = false) {
  if (!phrase) return;
  if (state.micState !== 'idle') pauseHandsFree();
  audio.stopPlayback();
  if (!('speechSynthesis' in window)) {
    showError('errSpeechUnsupported');
    return;
  }
  stopReferenceSpeech();
  const text = getDisplayText(phrase, state.chineseScript);
  const utt = new SpeechSynthesisUtterance(text);
  utt.lang =
    state.mode === 'ja'
      ? 'ja-JP'
      : state.chineseScript === 'simplified'
        ? 'zh-CN'
        : 'zh-TW';
  utt.rate = slow ? 0.58 : 0.96;
  window.speechSynthesis.speak(utt);
}

function updateEqualizer(rms) {
  const active = state.micState === 'speaking' || state.micState === 'listening';
  el.eqBars.classList.toggle('active', active);
  const level = state.micState === 'speaking' ? Math.min(1, Math.max(0.24, rms * 11)) : active ? 0.16 : 0;
  const weights = [0.42, 0.74, 1.0, 0.74, 0.42];
  eqBarNodes.forEach((bar, i) => {
    const wave =
      state.micState === 'speaking' ? 0.8 + Math.sin(performance.now() / 65 + i * 1.3) * 0.2 : 1;
    bar.style.height = `${Math.max(4, Math.round(4 + 16 * weights[i] * level * wave))}px`;
  });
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
  el.promptCard.classList.remove('is-speaking');
  updateEqualizer(0);
  renderMicButton();
  renderPackOrProgressBar();
}

function resetSession() {
  pauseHandsFree();
  audio.stopPlayback();
  stopReferenceSpeech();
  if (state.selectedPackId === RANDOM_PACK_ID) {
    state.sessionPhrases = getPackPhrases(state.mode, RANDOM_PACK_ID);
  }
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

function selectPack(packId) {
  pauseHandsFree();
  state.selectedPackId = packId;
  state.sessionPhrases = getPackPhrases(state.mode, packId);
  resetSession();
}

function setUILanguage(nextLang) {
  state.lang = nextLang;
  savePref(STORAGE_KEYS.lang, nextLang);
  if (nextLang === 'zh-TW') {
    state.chineseScript = 'traditional';
    state.readingStyle = 'zhuyin';
    savePref(STORAGE_KEYS.script, 'traditional');
    savePref(STORAGE_KEYS.reading, 'zhuyin');
  } else if (state.readingStyle === 'zhuyin') {
    state.readingStyle = 'both';
    savePref(STORAGE_KEYS.reading, 'both');
  }
  renderAll();
}

function setChineseScript(nextScript) {
  state.chineseScript = nextScript;
  savePref(STORAGE_KEYS.script, nextScript);
  if (nextScript === 'simplified') {
    state.readingStyle = 'pinyin';
  } else {
    state.readingStyle = state.lang === 'zh-TW' ? 'zhuyin' : 'both';
  }
  savePref(STORAGE_KEYS.reading, state.readingStyle);
  renderAll();
}

function setReadingStyle(nextStyle) {
  state.readingStyle = nextStyle;
  savePref(STORAGE_KEYS.reading, nextStyle);
  renderAll();
}

function setLabOpen(open) {
  state.labOpen = open;
  el.labToggle.setAttribute('aria-expanded', String(open));
  el.labModal.classList.toggle('hidden', !open);
  if (open) renderLabMetrics();
}

function renderPackOrProgressBar() {
  const dict = t();
  const isFresh = state.phase === 'session' && state.takes.length === 0 && state.micState === 'idle';
  el.packBar.classList.toggle('hidden', !isFresh);
  el.progressRow.classList.toggle('hidden', isFresh || state.phase === 'summary');

  if (isFresh) {
    el.packBar.innerHTML = '';
    const packs = PACKS[state.mode] || [];
    packs.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pack-pill${state.selectedPackId === p.id ? ' active' : ''}`;
      btn.textContent = state.lang === 'zh-TW' ? p.titleZhTw : p.titleJa;
      btn.addEventListener('click', () => selectPack(p.id));
      el.packBar.appendChild(btn);
    });
    const randBtn = document.createElement('button');
    randBtn.type = 'button';
    randBtn.className = `pack-pill${state.selectedPackId === RANDOM_PACK_ID ? ' active' : ''}`;
    randBtn.textContent = dict.packRandom;
    randBtn.addEventListener('click', () => selectPack(RANDOM_PACK_ID));
    el.packBar.appendChild(randBtn);
  } else if (state.phase === 'session') {
    el.progressPackTitle.textContent = getActivePackTitle();
    const segs = el.progressSegments.querySelectorAll('.seg');
    segs.forEach((seg, idx) => {
      seg.className = 'seg';
      if (idx < state.takes.length) seg.classList.add('done');
      else if (idx === state.stepIndex) seg.classList.add('current');
    });
    const total = state.sessionPhrases.length;
    el.stepCounter.textContent = `${String(Math.min(state.stepIndex + 1, total)).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
    el.btnResetSession.classList.toggle('hidden', state.takes.length === 0);
  }
}

function renderReadingBox(phrase) {
  const dict = t();
  el.readingBox.innerHTML = '';

  if (state.mode === 'ja') {
    const p = document.createElement('span');
    p.className = 'reading-romaji';
    p.textContent = phrase.pinyin || '';
    el.readingBox.appendChild(p);
    return;
  }

  const eff = effectiveReadingStyle('zh');
  if (eff === 'both' && phrase.zhuyin && phrase.pinyin) {
    const row1 = document.createElement('div');
    row1.className = 'reading-row';
    const b1 = document.createElement('span');
    b1.className = 'reading-badge';
    b1.textContent = dict.readingLabelPinyin;
    const t1 = document.createElement('span');
    t1.className = 'reading-pinyin';
    t1.textContent = phrase.pinyin;
    row1.append(b1, t1);

    const hr = document.createElement('hr');
    hr.className = 'hairline';

    const row2 = document.createElement('div');
    row2.className = 'reading-row';
    const b2 = document.createElement('span');
    b2.className = 'reading-badge zhuyin-badge';
    b2.textContent = dict.readingLabelZhuyin;
    const t2 = document.createElement('span');
    t2.className = 'reading-zhuyin';
    t2.textContent = phrase.zhuyin;
    row2.append(b2, t2);

    el.readingBox.append(row1, hr, row2);
  } else if (eff === 'zhuyin' && phrase.zhuyin) {
    const z = document.createElement('span');
    z.className = 'reading-zhuyin solo';
    z.textContent = phrase.zhuyin;
    el.readingBox.appendChild(z);
  } else {
    const p = document.createElement('span');
    p.className = 'reading-pinyin solo';
    p.textContent = phrase.pinyin || '';
    el.readingBox.appendChild(p);
  }
}

function renderSessionView() {
  const dict = t();
  const phrases = state.sessionPhrases;
  const current = phrases[Math.min(state.stepIndex, phrases.length - 1)];

  el.heroTitle.textContent = state.mode === 'ja' ? dict.heroTitleJa : dict.heroTitleZh;
  el.promptCue.textContent = dict.promptCue;
  el.promptText.textContent = getDisplayText(current, state.chineseScript);
  el.labelRefPlay.textContent = dict.btnListenRef;
  el.btnRefSlow.textContent = dict.btnListenRefSlow;

  el.zhInlineToggles.classList.toggle('hidden', state.mode !== 'zh');
  if (state.mode === 'zh') {
    el.btnScriptToggle.textContent =
      state.chineseScript === 'traditional' ? dict.scriptTraditional : dict.scriptSimplified;
    el.btnReadingToggle.classList.toggle('hidden', state.chineseScript === 'simplified');
    el.btnReadingToggle.textContent =
      state.readingStyle === 'zhuyin'
        ? dict.readingZhuyin
        : state.readingStyle === 'pinyin'
          ? dict.readingPinyin
          : dict.readingBoth;
  }

  renderReadingBox(current);

  const meaning = state.lang === 'zh-TW' ? current.meaningZhTw : current.meaningJa;
  if (meaning) {
    el.promptMeaning.textContent = meaning;
    el.promptMeaning.classList.remove('hidden');
  } else {
    el.promptMeaning.classList.add('hidden');
  }

  el.promptTip.textContent = getVocalTip(state.mode, current.group, state.lang);

  // 5-Step Strip
  el.stepStrip.innerHTML = '';
  phrases.forEach((p, idx) => {
    const isDone = idx < state.takes.length;
    const isCurrent = idx === state.stepIndex && !isDone;
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = `step-tile${isCurrent ? ' current' : ''}${isDone ? ' done' : ''}`;

    const top = document.createElement('span');
    top.className = 'step-tile-top';
    if (isDone) {
      const take = state.takes[idx];
      const v = verdictFromNativeScore(toNativeScore(take.result.tightnessScore));
      top.classList.add(v);
      top.textContent = verdictLabel(v);
    } else {
      top.textContent = String(idx + 1);
    }

    const txt = document.createElement('span');
    txt.className = 'step-tile-text';
    txt.textContent = getDisplayText(p, state.chineseScript);

    tile.append(top, txt);
    tile.addEventListener('click', () => {
      if (state.micState === 'idle' && state.takes.length === 0) {
        state.stepIndex = idx;
        renderSessionView();
      }
    });
    el.stepStrip.appendChild(tile);
  });
}

function renderMicButton() {
  const dict = t();
  el.btnRecord.dataset.state = state.micState;
  el.promptCard.classList.toggle('is-speaking', state.micState === 'speaking');

  if (state.micState === 'idle') {
    el.labelRecord.textContent = state.takes.length > 0 ? dict.btnResume : dict.btnStart;
    updateEqualizer(0);
  } else if (state.micState === 'listening') {
    el.labelRecord.textContent = dict.btnListening;
    updateEqualizer(0);
  } else if (state.micState === 'speaking') {
    el.labelRecord.textContent = dict.btnSpeaking;
  } else {
    el.labelRecord.textContent = dict.btnNextStep;
    updateEqualizer(0);
  }
}

function computeSummaryStats() {
  const total = state.takes.length;
  const nativeScores = state.takes.map((item) => toNativeScore(item.result.tightnessScore));
  const verdicts = nativeScores.map((ns) => verdictFromNativeScore(ns));
  const clearCount = verdicts.filter((v) => v === 'clear').length;
  const avgNative = Math.round(nativeScores.reduce((a, b) => a + b, 0) / total);
  const avgTightness = Math.round(
    state.takes.reduce((a, b) => a + b.result.tightnessScore, 0) / total
  );
  const rank = rankFromResult(clearCount, total, avgNative);

  let bestIndex = 0;
  let watchIndex = 0;
  for (let i = 1; i < nativeScores.length; i++) {
    if (nativeScores[i] > nativeScores[bestIndex]) bestIndex = i;
    if (nativeScores[i] < nativeScores[watchIndex]) watchIndex = i;
  }

  return { clearCount, total, rank, avgNative, avgTightness, bestIndex, watchIndex, verdicts, nativeScores };
}

function buildInsight(stats) {
  const dict = t();
  const best = getDisplayText(state.takes[stats.bestIndex].phrase, state.chineseScript);
  const watchItem = state.takes[stats.watchIndex];
  const watch = getDisplayText(watchItem.phrase, state.chineseScript);

  if (stats.verdicts[stats.watchIndex] === 'clear') {
    return (state.mode === 'ja' ? dict.insightJaGood : dict.insightZhGood).replace('{best}', best);
  }
  if (state.mode === 'ja') {
    const tpl = watchItem.phrase.onsetType === 'vowel' ? dict.coachJaVowel : dict.coachJaPlosive;
    return tpl.replace('{watch}', watch);
  }
  const tpl = watchItem.phrase.onsetType === 'vowel' ? dict.coachZhVowel : dict.coachZhPlosive;
  return tpl.replace('{watch}', watch);
}

function computeProgressBadge(stats) {
  const dict = t();
  if (stats.clearCount >= stats.total) return dict.perfectHint;
  if (!state.isDemoSet) {
    const key = `${state.mode}:${state.selectedPackId}`;
    const prev = state.packBests[key];
    if (prev && typeof prev.best === 'number') {
      if (stats.clearCount > prev.best) return dict.newBestBadge;
      if (stats.clearCount > prev.last) {
        return dict.prevDiffUp.replace('{diff}', String(stats.clearCount - prev.last));
      }
      if (stats.clearCount === prev.last) {
        return dict.prevDiffSame.replace('{prev}', String(prev.last));
      }
    }
  }
  if (stats.clearCount === Math.max(1, stats.total - 1)) return dict.almostHint;
  return '';
}

function recordPackBest(stats) {
  if (state.isDemoSet) return;
  const key = `${state.mode}:${state.selectedPackId}`;
  const prev = state.packBests[key];
  state.packBests[key] = {
    best: Math.max(stats.clearCount, prev?.best ?? 0),
    last: stats.clearCount,
  };
  savePackBests();
}

function getRefCompareInfo(avgNative) {
  const dict = t();
  const ref = state.referenceSet && state.referenceSet.mode === state.mode ? state.referenceSet : null;
  const isCurrentRef = ref && state.currentRunId && ref.id === state.currentRunId;
  if (!ref || isCurrentRef) return { ref, isCurrentRef, text: '' };
  const diff = Math.abs(avgNative - ref.avgNative);
  return { ref, isCurrentRef, text: diff <= 8 ? dict.refCompareSame : dict.refCompareDiff };
}

async function renderSharePoster(stats, refInfo, progressBadge) {
  const dict = t();
  const seq = ++cardRenderSeq;
  const enriched = state.takes.map((take, idx) => ({
    displayText: getDisplayText(take.phrase, state.chineseScript),
    verdict: stats.verdicts[idx],
    verdictLabel: verdictLabel(stats.verdicts[idx]),
    result: take.result,
  }));

  const { blob, dataUrl } = await generateShareCard({
    mode: state.mode,
    packTitle: getActivePackTitle(),
    clearCount: stats.clearCount,
    total: stats.total,
    rank: stats.rank,
    avgTightness: stats.avgTightness,
    tierLabel: getTierLabel(stats.avgNative),
    insight: buildInsight(stats),
    takes: enriched,
    bestIndex: stats.bestIndex,
    watchIndex: stats.watchIndex,
    progressBadge,
    refCompareText: refInfo.text,
    dict,
  });

  if (seq !== cardRenderSeq) return;
  latestShareBlob = blob;
  latestShareDataUrl = dataUrl;
  el.summaryCardImg.src = dataUrl;
}

function formatReadingText(phrase) {
  if (state.mode === 'ja') return phrase.pinyin || '';
  const eff = effectiveReadingStyle('zh');
  if (eff === 'both' && phrase.zhuyin && phrase.pinyin) {
    return `${phrase.zhuyin} / ${phrase.pinyin}`;
  }
  if (eff === 'zhuyin') return phrase.zhuyin || phrase.pinyin || '';
  return phrase.pinyin || '';
}

function renderSummaryView() {
  const dict = t();
  if (state.takes.length === 0) return;

  const stats = computeSummaryStats();
  const refInfo = getRefCompareInfo(stats.avgNative);
  const progressBadge = computeProgressBadge(stats);

  el.labelShareAction.textContent = dict.btnShareAction;
  el.labelCopyLink.textContent = dict.btnCopyLink;
  el.detailSectionTitle.textContent = dict.detailSectionTitle;
  el.btnRestart.textContent = dict.btnRestart;
  el.btnSetRef.classList.toggle('active', Boolean(refInfo.isCurrentRef));
  el.labelSetRef.textContent = refInfo.isCurrentRef ? dict.btnClearRef : dict.btnSetRef;

  renderSharePoster(stats, refInfo, progressBadge);

  el.summaryList.innerHTML = '';
  const eff = effectiveReadingStyle(state.mode);
  state.takes.forEach((take, idx) => {
    const v = stats.verdicts[idx];
    const isExpanded = state.expandedIndex === idx;

    const card = document.createElement('div');
    card.className = `row-card${isExpanded ? ' expanded' : ''}`;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'row-btn';

    const left = document.createElement('div');
    left.className = 'row-left';

    const phraseEl = document.createElement('span');
    phraseEl.className = 'row-phrase';
    phraseEl.textContent = getDisplayText(take.phrase, state.chineseScript);
    left.appendChild(phraseEl);

    const readingText = formatReadingText(take.phrase);
    if (readingText) {
      const rEl = document.createElement('span');
      rEl.className = `row-reading${state.mode === 'zh' && eff !== 'pinyin' ? ' has-zhuyin' : ''}`;
      rEl.textContent = readingText;
      left.appendChild(rEl);
    }

    const right = document.createElement('div');
    right.className = 'row-right';
    const vEl = document.createElement('strong');
    vEl.className = `row-verdict ${v}`;
    vEl.textContent = verdictLabel(v);
    const caret = document.createElement('span');
    caret.className = 'row-caret';
    caret.innerHTML = CHEVRON_SVG;
    right.append(vEl, caret);

    btn.append(left, right);
    btn.addEventListener('click', () => {
      state.expandedIndex = isExpanded ? null : idx;
      renderSummaryView();
      if (state.labOpen) renderLabMetrics();
    });
    card.appendChild(btn);

    if (isExpanded) {
      const detail = document.createElement('div');
      detail.className = 'row-detail';

      const refZoom =
        refInfo.ref && !refInfo.isCurrentRef
          ? refInfo.ref.byPromptId.get(take.phrase.id)?.zoom || null
          : null;

      const canvasWrap = document.createElement('div');
      canvasWrap.className = 'detail-canvas-wrap';
      const canvas = document.createElement('canvas');
      canvas.className = 'detail-canvas';
      canvasWrap.appendChild(canvas);

      const refRow = document.createElement('div');
      refRow.className = 'compare-row';
      const refBtn = document.createElement('button');
      refBtn.type = 'button';
      refBtn.className = 'compare-btn ref';
      refBtn.innerHTML = `${SPEAKER_SVG}<span>${dict.btnListenRef}</span>`;
      refBtn.addEventListener('click', () => playReference(take.phrase, false));

      const refSlowBtn = document.createElement('button');
      refSlowBtn.type = 'button';
      refSlowBtn.className = 'compare-btn ref slow';
      refSlowBtn.textContent = `${dict.btnListenRef} 0.5x`;
      refSlowBtn.addEventListener('click', () => playReference(take.phrase, true));
      refRow.append(refBtn, refSlowBtn);

      const yourRow = document.createElement('div');
      yourRow.className = 'compare-row';
      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'compare-btn';
      playBtn.innerHTML = `${PLAY_SVG}<span>${dict.btnYourVoice}</span>`;
      playBtn.addEventListener('click', () => playTake(take, 1.0));

      const slowBtn = document.createElement('button');
      slowBtn.type = 'button';
      slowBtn.className = 'compare-btn slow';
      slowBtn.textContent = `${dict.btnYourVoice} 0.5x`;
      slowBtn.addEventListener('click', () => playTake(take, 0.5));
      yourRow.append(playBtn, slowBtn);

      detail.append(canvasWrap, refRow, yourRow);
      card.appendChild(detail);

      requestAnimationFrame(() => {
        drawOnsetGraph(canvas, take.result.zoom, {
          score: take.result.tightnessScore,
          referenceZoom: refZoom,
        });
      });
    }

    el.summaryList.appendChild(card);
  });
}

function renderLabMetrics() {
  const target =
    state.expandedIndex !== null && state.takes[state.expandedIndex]
      ? state.takes[state.expandedIndex]
      : state.takes[state.takes.length - 1] || null;
  if (!target) {
    el.metricRiseVal.textContent = '—';
    el.metricSlopeVal.textContent = '—';
    el.metricEarlyVal.textContent = '—';
    el.metricEdgeVal.textContent = '—';
    return;
  }
  const { metrics } = target.result;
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

  el.labTitle.textContent = dict.labTitle;
  el.labClose.textContent = dict.closeLabel;
  el.uiLangLabel.textContent = dict.uiLangLabel;
  el.uiLangJa.classList.toggle('active', state.lang === 'ja');
  el.uiLangZh.classList.toggle('active', state.lang === 'zh-TW');
  el.scriptLabel.textContent = dict.scriptLabel;
  el.scriptTrad.textContent = dict.scriptTraditional;
  el.scriptSimp.textContent = dict.scriptSimplified;
  el.scriptTrad.classList.toggle('active', state.chineseScript === 'traditional');
  el.scriptSimp.classList.toggle('active', state.chineseScript === 'simplified');
  el.readingStyleGroup.classList.toggle('hidden', state.chineseScript === 'simplified');
  el.readingStyleLabel.textContent = dict.readingStyleLabel;
  el.readingZhuyin.textContent = dict.readingZhuyin;
  el.readingPinyin.textContent = dict.readingPinyin;
  el.readingBoth.textContent = dict.readingBoth;
  el.readingZhuyin.classList.toggle('active', state.readingStyle === 'zhuyin');
  el.readingPinyin.classList.toggle('active', state.readingStyle === 'pinyin');
  el.readingBoth.classList.toggle('active', state.readingStyle === 'both');

  el.metricRiseLabel.textContent = dict.metricRise;
  el.metricSlopeLabel.textContent = dict.metricSlope;
  el.metricEarlyLabel.textContent = dict.metricEarly;
  el.metricEdgeLabel.textContent = dict.metricEdge;
  el.calibrationLabel.textContent = dict.calibrationLabel;
  el.calibrationSlider.value = String(state.calibrationOffset);
  el.calibrationValue.textContent =
    state.calibrationOffset > 0 ? `+${state.calibrationOffset}` : String(state.calibrationOffset);
  el.demoTitle.textContent = dict.demoTitle;
  el.btnDemoSoft.textContent = dict.demoSoftSet;
  el.btnDemoTight.textContent = dict.demoTightSet;
  el.errorDismiss.textContent = dict.dismissError;

  const isSummary = state.phase === 'summary';
  el.sessionView.classList.toggle('hidden', isSummary);
  el.summaryView.classList.toggle('hidden', !isSummary);
  el.dockSession.classList.toggle('hidden', isSummary);
  el.dockSummary.classList.toggle('hidden', !isSummary);

  renderPackOrProgressBar();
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
  stopReferenceSpeech();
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
      onsetType: take.phrase.onsetType || 'vowel',
    });
    if (updated.ok) take.result = updated;
  }
  renderAll();
}

function runDemoSet(targetMode) {
  pauseHandsFree();
  stopReferenceSpeech();
  const sampleRate = 44100;
  state.mode = targetMode;
  state.selectedPackId = PACKS[targetMode][0].id;
  const phrases = PACKS[targetMode][0].phrases;
  state.sessionPhrases = phrases;

  const pattern =
    targetMode === 'ja'
      ? ['jpPhrase', 'jpPlosive', 'zhPhrase', 'jpPhrase', 'naturalSoft']
      : ['zhPhrase', 'zhPlosive', 'jpPhrase', 'zhPhrase', 'tight'];

  state.takes = phrases.map((p, idx) => {
    const samples = generateSyntheticWave(pattern[idx], sampleRate);
    const result = analyzeOnset(samples, sampleRate, {
      calibrationOffset: state.calibrationOffset,
      onsetType: p.onsetType,
    });
    return { phrase: p, samples, sampleRate, result };
  });

  state.stepIndex = phrases.length;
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
  stopReferenceSpeech();
  clearError();
  audio.stopPlayback();

  state.sessionActive = true;
  state.micState = 'listening';
  renderPackOrProgressBar();
  renderMicButton();

  try {
    await audio.openSession();
  } catch (err) {
    state.sessionActive = false;
    state.micState = 'idle';
    renderPackOrProgressBar();
    renderMicButton();
    if (err?.code === 'INSECURE_CONTEXT') showError('errInsecure');
    else if (err?.code === 'MIC_DENIED') showError('errMicDenied');
    else showError('errUnsupported');
    return;
  }

  const phrases = state.sessionPhrases;
  while (state.sessionActive && state.phase === 'session' && state.stepIndex < phrases.length) {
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

    if (!state.sessionActive || cap.status === 'aborted') break;
    if (cap.status === 'timeout') {
      pauseHandsFree();
      showError('errTimeout');
      break;
    }

    if (cap.status === 'captured') {
      const currentPhrase = phrases[state.stepIndex];
      const result = analyzeOnset(cap.samples, cap.sampleRate, {
        calibrationOffset: state.calibrationOffset,
        onsetType: currentPhrase.onsetType,
      });

      if (!result.ok) {
        showError('errNoiseOrShort');
        continue;
      }

      clearError();
      state.takes[state.stepIndex] = {
        phrase: currentPhrase,
        samples: cap.samples,
        sampleRate: cap.sampleRate,
        result,
      };

      const v = verdictFromNativeScore(toNativeScore(result.tightnessScore));
      el.stepFeedback.textContent = verdictLabel(v);
      el.stepFeedback.className = `step-feedback ${v}`;
      state.micState = 'advancing';
      renderPackOrProgressBar();
      renderSessionView();
      renderMicButton();
      if (state.labOpen) renderLabMetrics();

      const completed = await waitAdvance(AUTO_ADVANCE_MS);
      el.stepFeedback.classList.add('hidden');
      if (!completed || !state.sessionActive) break;

      if (state.stepIndex + 1 >= phrases.length) {
        state.sessionActive = false;
        audio.closeSession();
        state.micState = 'idle';
        state.phase = 'summary';
        state.isDemoSet = false;
        state.expandedIndex = null;
        state.currentRunId = `run-${Date.now()}`;
        const stats = computeSummaryStats();
        recordPackBest(stats);
        renderAll();
        break;
      } else {
        state.stepIndex += 1;
        renderPackOrProgressBar();
        renderSessionView();
      }
    }
  }
}

async function shareOrDownloadImage() {
  if (!latestShareBlob && !latestShareDataUrl) return;
  const filename = `hitokoe-${state.mode}.png`;

  if (latestShareBlob && navigator.canShare) {
    try {
      const file = new File([latestShareBlob], filename, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Hitokoe' });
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
  if (state.micState === 'idle') runHandsFreeSession();
  else pauseHandsFree();
});

[el.modeJa, el.modeZh].forEach((tab) => {
  tab.addEventListener('click', () => {
    const nextMode = tab.dataset.mode;
    if (nextMode === state.mode) return;
    state.mode = nextMode;
    state.selectedPackId = PACKS[nextMode][0].id;
    state.sessionPhrases = PACKS[nextMode][0].phrases;
    resetSession();
  });
});

el.btnScriptToggle.addEventListener('click', () => {
  setChineseScript(state.chineseScript === 'traditional' ? 'simplified' : 'traditional');
});

el.btnReadingToggle.addEventListener('click', () => {
  const order = ['both', 'pinyin', 'zhuyin'];
  const next = order[(order.indexOf(state.readingStyle) + 1) % order.length];
  setReadingStyle(next);
});

el.btnRefPlay.addEventListener('click', () => {
  const p = state.sessionPhrases[Math.min(state.stepIndex, state.sessionPhrases.length - 1)];
  playReference(p, false);
});

el.btnRefSlow.addEventListener('click', () => {
  const p = state.sessionPhrases[Math.min(state.stepIndex, state.sessionPhrases.length - 1)];
  playReference(p, true);
});

el.errorDismiss.addEventListener('click', clearError);
el.btnResetSession.addEventListener('click', resetSession);
el.btnRestart.addEventListener('click', resetSession);

el.btnSetRef.addEventListener('click', () => {
  if (state.takes.length === 0) return;
  if (state.referenceSet && state.referenceSet.id === state.currentRunId) {
    state.referenceSet = null;
    renderSummaryView();
    return;
  }
  const stats = computeSummaryStats();
  const byPromptId = new Map();
  for (const take of state.takes) {
    byPromptId.set(take.phrase.id, take.result);
  }
  state.referenceSet = {
    id: state.currentRunId || `ref-${Date.now()}`,
    mode: state.mode,
    avgNative: stats.avgNative,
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

el.uiLangJa.addEventListener('click', () => setUILanguage('ja'));
el.uiLangZh.addEventListener('click', () => setUILanguage('zh-TW'));
el.scriptTrad.addEventListener('click', () => setChineseScript('traditional'));
el.scriptSimp.addEventListener('click', () => setChineseScript('simplified'));
el.readingZhuyin.addEventListener('click', () => setReadingStyle('zhuyin'));
el.readingPinyin.addEventListener('click', () => setReadingStyle('pinyin'));
el.readingBoth.addEventListener('click', () => setReadingStyle('both'));

el.calibrationSlider.addEventListener('input', (e) => {
  state.calibrationOffset = Math.max(-20, Math.min(20, Math.round(Number(e.target.value) || 0)));
  el.calibrationValue.textContent =
    state.calibrationOffset > 0 ? `+${state.calibrationOffset}` : String(state.calibrationOffset);
  savePref(STORAGE_KEYS.calibration, state.calibrationOffset);
  reanalyzeAllTakes();
});

el.btnDemoSoft.addEventListener('click', () => runDemoSet('ja'));
el.btnDemoTight.addEventListener('click', () => runDemoSet('zh'));

window.addEventListener('resize', () => {
  if (state.phase === 'summary' && state.expandedIndex !== null) {
    renderSummaryView();
  }
});

renderAll();
